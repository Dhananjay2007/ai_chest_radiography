// Google Maps Place API Service
// Fetches nearby doctors/hospitals using Google Places API

interface PlaceResult {
  place_id: string;
  name: string;
  vicinity: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  rating?: number;
  user_ratings_total?: number;
  types: string[];
  opening_hours?: {
    open_now: boolean;
  };
  formatted_phone_number?: string;
  formatted_address?: string;
}

interface NearbyDoctor {
  id: string;
  name: string;
  specialization: string;
  hospital: string;
  distance: string;
  rating: number;
  experience: string;
  availability: string[];
  timing: string;
  phone: string;
  address: string;
  image: string;
  consultationFee: string;
  lat: number;
  lng: number;
}

class GoogleMapsService {
  private apiKey: string;
  private placesService: google.maps.places.PlacesService | null = null;
  private geocoder: google.maps.Geocoder | null = null;

  constructor() {
    this.apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  }

  // Initialize Google Maps services
  async initialize(): Promise<void> {
    if (!this.apiKey) {
      console.error('❌ Google Maps API key not found in .env file');
      throw new Error('Google Maps API key is required. Please add VITE_GOOGLE_MAPS_API_KEY to your .env file');
    }

    // Load Google Maps script if not already loaded
    if (!window.google) {
      await this.loadGoogleMapsScript();
    }

    // Initialize services
    const mapDiv = document.createElement('div');
    const map = new google.maps.Map(mapDiv);
    this.placesService = new google.maps.places.PlacesService(map);
    this.geocoder = new google.maps.Geocoder();
  }

  // Load Google Maps script dynamically
  private loadGoogleMapsScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (window.google) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${this.apiKey}&libraries=places`;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load Google Maps script'));
      document.head.appendChild(script);
    });
  }

  // Calculate distance between two coordinates (in km)
  private calculateDistance(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
  ): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRad(lat2 - lat1);
    const dLng = this.toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) *
        Math.cos(this.toRad(lat2)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  // Determine specialization based on place types and keywords
  private determineSpecialization(place: PlaceResult | google.maps.places.PlaceResult): string {
    const name = (place.name || '').toLowerCase();
    
    if (name.includes('pulmonologist') || name.includes('pulmonary') || name.includes('respiratory')) {
      return 'Pulmonologist';
    } else if (name.includes('cardio')) {
      return 'Cardiologist';
    } else if (name.includes('ortho')) {
      return 'Orthopedic Surgeon';
    } else if (name.includes('pediatric') || name.includes('child')) {
      return 'Pediatrician';
    } else if (name.includes('neuro')) {
      return 'Neurologist';
    } else if (name.includes('derma')) {
      return 'Dermatologist';
    } else if (name.includes('gynec') || name.includes('obstet')) {
      return 'Gynecologist';
    } else if (name.includes('ent') || name.includes('otorhinolaryngologist')) {
      return 'ENT Specialist';
    } else {
      return 'General Physician';
    }
  }

  // Generate random availability days
  private generateAvailability(): string[] {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const numDays = Math.floor(Math.random() * 3) + 3; // 3-5 days
    const shuffled = days.sort(() => 0.5 - Math.random());
    return shuffled.slice(0, numDays).sort();
  }

  // Search for nearby doctors/hospitals
  async searchNearbyDoctors(
    latitude: number,
    longitude: number,
    radius: number = 5000 // 5km default
  ): Promise<NearbyDoctor[]> {
    if (!this.placesService) {
      await this.initialize();
    }

    return new Promise((resolve, reject) => {
      if (!this.placesService) {
        reject(new Error('Places service not initialized'));
        return;
      }

      const location = new google.maps.LatLng(latitude, longitude);

      const request: google.maps.places.PlaceSearchRequest = {
        location,
        radius,
        type: 'doctor', // Search for doctors
        keyword: 'doctor clinic hospital medical'
      };

      this.placesService.nearbySearch(request, (results, status) => {
        if (status === google.maps.places.PlacesServiceStatus.OK && results) {
          const doctors: NearbyDoctor[] = results.slice(0, 10).map((place, index) => {
            const lat = place.geometry?.location?.lat?.() ?? 0;
            const lng = place.geometry?.location?.lng?.() ?? 0;
            
            const distance = this.calculateDistance(
              latitude,
              longitude,
              lat,
              lng
            );

            return {
              id: place.place_id ?? `doctor-${index}`,
              name: place.name || 'Unknown Doctor',
              specialization: this.determineSpecialization(place),
              hospital: place.vicinity || place.name || 'Unknown Hospital',
              distance: `${distance.toFixed(1)} km`,
              rating: place.rating || 4.0 + Math.random(),
              experience: `${Math.floor(Math.random() * 15) + 5} years`,
              availability: this.generateAvailability(),
              timing: place.opening_hours?.open_now 
                ? '9:00 AM - 6:00 PM' 
                : '10:00 AM - 5:00 PM',
              phone: place.formatted_phone_number || '+91 98765 43210',
              address: place.formatted_address || place.vicinity || 'Address not available',
              image: index % 2 === 0 ? '👨‍⚕️' : '👩‍⚕️',
              consultationFee: `₹${Math.floor(Math.random() * 500) + 300}`,
              lat: lat,
              lng: lng
            };
          });

          // Sort by distance
          doctors.sort((a, b) => {
            const distA = parseFloat(a.distance);
            const distB = parseFloat(b.distance);
            return distA - distB;
          });

          console.log(`✅ Found ${doctors.length} nearby doctors`);
          resolve(doctors);
        } else {
          console.error('❌ Places search failed:', status);
          reject(new Error(`Failed to search places: ${status}`));
        }
      });
    });
  }

  // Get address from coordinates using Geocoding
  async getAddressFromCoordinates(lat: number, lng: number): Promise<string> {
    if (!this.geocoder) {
      await this.initialize();
    }

    return new Promise((resolve, reject) => {
      if (!this.geocoder) {
        reject(new Error('Geocoder not initialized'));
        return;
      }

      const latlng = { lat, lng };

      this.geocoder.geocode({ location: latlng }, (results, status) => {
        if (status === 'OK' && results && results[0]) {
          resolve(results[0].formatted_address);
        } else {
          reject(new Error(`Geocoding failed: ${status}`));
        }
      });
    });
  }

  // Get directions URL
  getDirectionsUrl(
    originLat: number,
    originLng: number,
    destLat: number,
    destLng: number
  ): string {
    // Validate coordinates are numbers
    if (!isFinite(originLat) || !isFinite(originLng) || !isFinite(destLat) || !isFinite(destLng)) {
      console.warn('Invalid coordinates for directions:', { originLat, originLng, destLat, destLng });
      return 'https://maps.google.com';
    }
    return `https://www.google.com/maps/dir/?api=1&origin=${originLat},${originLng}&destination=${destLat},${destLng}&travelmode=driving`;
  }
}

// Export singleton instance
export const googleMapsService = new GoogleMapsService();

// Type declarations for Google Maps
declare global {
  interface Window {
    google: typeof google;
  }
}
