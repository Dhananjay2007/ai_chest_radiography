import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../contexts/TranslationContext';
import { translationService, LANGUAGE_CODES } from '../services/translationService';
import { googleMapsService } from '../services/googleMapsService';

interface Doctor {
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
  lat?: number;
  lng?: number;
}

interface AppointmentSlot {
  time: string;
  available: boolean;
}

const NearbyDoctors = () => {
  const navigate = useNavigate();
  const { currentLanguage } = useTranslation();
  const [locationPermission, setLocationPermission] = useState<'pending' | 'granted' | 'denied'>('pending');
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number, address: string} | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [patientNotes, setPatientNotes] = useState('');
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [useGoogleMaps, setUseGoogleMaps] = useState(false);
  
  const [t, setT] = useState({
    nearbySpecialists: 'Nearby Specialists',
    locationDenied: 'Location Access Denied',
    enableLocation: 'Showing doctors based on default location. Enable location for accurate results.',
    youAreHere: 'You are here',
    gettingLocation: 'Getting your location...',
    allSpecialists: 'All Specialists',
    pulmonologist: 'Pulmonologist',
    availableNow: 'Available Now',
    topRated: 'Top Rated',
    away: 'away',
    availableDays: 'Available Days',
    viewDetails: 'View Details',
    bookAppointment: 'Book Appointment',
    doctorDetails: 'Doctor Details',
    hospital: 'Hospital',
    address: 'Address',
    fromLocation: 'from your location',
    timings: 'Timings',
    contact: 'Contact',
    consultationFee: 'Consultation Fee',
    callNow: 'Call Now',
    getDirections: 'Get Directions',
    bookingTitle: 'Book Appointment',
    selectDate: 'Select Date',
    selectTime: 'Select Time Slot',
    additionalNotes: 'Additional Notes',
    notesPlaceholder: 'Any symptoms or concerns you want to discuss...',
    confirmBooking: 'Confirm Booking',
    bookingSuccess: 'Appointment Booked!',
    bookingMessage: 'Your appointment has been confirmed. You will receive a confirmation call shortly.',
    close: 'Close'
  });
  
  useEffect(() => {
    const translateUI = async () => {
      if (currentLanguage === 'English') return;
      
      const langCode = LANGUAGE_CODES[currentLanguage] || 'en';
      const texts = {
        nearbySpecialists: 'Nearby Specialists',
        locationDenied: 'Location Access Denied',
        enableLocation: 'Showing doctors based on default location. Enable location for accurate results.',
        youAreHere: 'You are here',
        gettingLocation: 'Getting your location...',
        allSpecialists: 'All Specialists',
        pulmonologist: 'Pulmonologist',
        availableNow: 'Available Now',
        topRated: 'Top Rated',
        away: 'away',
        availableDays: 'Available Days',
        viewDetails: 'View Details',
        bookAppointment: 'Book Appointment',
        doctorDetails: 'Doctor Details',
        hospital: 'Hospital',
        address: 'Address',
        fromLocation: 'from your location',
        timings: 'Timings',
        contact: 'Contact',
        consultationFee: 'Consultation Fee',
        callNow: 'Call Now',
        getDirections: 'Get Directions',
        bookingTitle: 'Book Appointment',
        selectDate: 'Select Date',
        selectTime: 'Select Time Slot',
        additionalNotes: 'Additional Notes',
        notesPlaceholder: 'Any symptoms or concerns you want to discuss...',
        confirmBooking: 'Confirm Booking',
        bookingSuccess: 'Appointment Booked!',
        bookingMessage: 'Your appointment has been confirmed. You will receive a confirmation call shortly.',
        close: 'Close'
      };
      
      const keys = Object.keys(texts);
      
      // Instant translation from dictionary!
      const translated = translationService.getPageTranslations(keys, langCode);
      setT(translated as typeof t);
      console.log(`✅ NearbyDoctors translated to ${currentLanguage} (instant)`);
    };
    
    translateUI();
  }, [currentLanguage]);

  // Initialize with mock doctors data (fallback if Google Maps fails)
  useEffect(() => {
    const mockDoctors: Doctor[] = [
      {
        id: '1',
        name: 'Dr. Rajesh Kumar',
        specialization: 'Pulmonologist',
        hospital: 'City Medical Center',
        distance: '1.2 km',
        rating: 4.8,
        experience: '15 years',
        availability: ['Mon', 'Wed', 'Fri'],
        timing: '9:00 AM - 5:00 PM',
        phone: '+91 98765 43210',
        address: 'MG Road, Bangalore - 560001',
        image: '👨‍⚕️',
        consultationFee: '₹500'
      },
      {
        id: '2',
        name: 'Dr. Priya Sharma',
        specialization: 'Infectious Disease Specialist',
        hospital: 'Apollo Hospital',
        distance: '2.5 km',
        rating: 4.9,
        experience: '12 years',
        availability: ['Tue', 'Thu', 'Sat'],
        timing: '10:00 AM - 6:00 PM',
        phone: '+91 98765 43211',
        address: 'Brigade Road, Bangalore - 560025',
        image: '👩‍⚕️',
        consultationFee: '₹800'
      },
      {
        id: '3',
        name: 'Dr. Arun Patel',
        specialization: 'Chest Physician',
        hospital: 'Fortis Hospital',
        distance: '3.8 km',
        rating: 4.7,
        experience: '20 years',
        availability: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        timing: '8:00 AM - 4:00 PM',
        phone: '+91 98765 43212',
        address: 'Bannerghatta Road, Bangalore - 560076',
        image: '👨‍⚕️',
        consultationFee: '₹600'
      },
      {
        id: '4',
        name: 'Dr. Kavitha Reddy',
        specialization: 'Pulmonologist',
        hospital: 'Manipal Hospital',
        distance: '4.2 km',
        rating: 4.6,
        experience: '10 years',
        availability: ['Wed', 'Thu', 'Fri', 'Sat'],
        timing: '11:00 AM - 7:00 PM',
        phone: '+91 98765 43213',
        address: 'HAL Airport Road, Bangalore - 560017',
        image: '👩‍⚕️',
        consultationFee: '₹550'
      },
      {
        id: '5',
        name: 'Dr. Suresh Iyer',
        specialization: 'Respiratory Medicine',
        hospital: 'Columbia Asia Hospital',
        distance: '5.1 km',
        rating: 4.8,
        experience: '18 years',
        availability: ['Mon', 'Wed', 'Fri', 'Sat'],
        timing: '9:30 AM - 5:30 PM',
        phone: '+91 98765 43214',
        address: 'Whitefield, Bangalore - 560066',
        image: '👨‍⚕️',
        consultationFee: '₹700'
      }
    ];
    setDoctors(mockDoctors);
  }, []);

  // Generate time slots
  const generateTimeSlots = (): AppointmentSlot[] => {
    const slots: AppointmentSlot[] = [];
    const times = [
      '9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
      '12:00 PM', '2:00 PM', '2:30 PM', '3:00 PM', '3:30 PM', '4:00 PM',
      '4:30 PM', '5:00 PM', '5:30 PM'
    ];
    
    times.forEach((time) => {
      slots.push({ time, available: Math.random() > 0.3 });
    });
    
    return slots;
  };

  const timeSlots = generateTimeSlots();

  useEffect(() => {
    if (locationPermission === 'pending') {
      setLoading(true);
      
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            setLocationPermission('granted');
            
            try {
              // Try to use Google Maps API if available
              const googleMapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
              
              if (googleMapsApiKey && googleMapsApiKey !== 'your_google_maps_api_key_here') {
                console.log('🗺️ Using Google Maps Place API for nearby doctors');
                setUseGoogleMaps(true);
                
                try {
                  // Initialize Google Maps and fetch nearby doctors
                  await googleMapsService.initialize();
                  const nearbyDoctors = await googleMapsService.searchNearbyDoctors(latitude, longitude, 5000);
                  
                  if (nearbyDoctors.length > 0) {
                    console.log(`✅ Found ${nearbyDoctors.length} nearby doctors from Google Maps`);
                    setDoctors(nearbyDoctors);
                  }
                  
                  // Get address from Google Maps
                  const address = await googleMapsService.getAddressFromCoordinates(latitude, longitude);
                  setUserLocation({ lat: latitude, lng: longitude, address });
                } catch (googleError) {
                  console.error('❌ Google Maps API error:', googleError);
                  console.log('⚠️ Falling back to OpenStreetMap and mock data');
                  setUseGoogleMaps(false);
                  
                  // Fallback to OpenStreetMap for address
                  const response = await fetch(
                    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
                  );
                  const data = await response.json();
                  const landmark = data.address?.suburb || data.address?.neighbourhood || data.address?.city || 'your location';
                  
                  setUserLocation({
                    lat: latitude,
                    lng: longitude,
                    address: `${landmark}, ${data.address?.city || ''}, ${data.address?.state || ''}`
                  });
                }
              } else {
                // No Google Maps API key, use OpenStreetMap
                console.log('ℹ️ Google Maps API key not configured, using OpenStreetMap and mock data');
                const response = await fetch(
                  `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
                );
                const data = await response.json();
                const landmark = data.address?.suburb || data.address?.neighbourhood || data.address?.city || 'your location';
                
                setUserLocation({
                  lat: latitude,
                  lng: longitude,
                  address: `${landmark}, ${data.address?.city || ''}, ${data.address?.state || ''}`
                });
              }
            } catch (error) {
              console.error('Error getting location data:', error);
              setUserLocation({
                lat: latitude,
                lng: longitude,
                address: 'Your current location'
              });
            }
            setLoading(false);
          },
          (error) => {
            console.error('Location permission denied:', error);
            setLocationPermission('denied');
            setLoading(false);
          }
        );
      } else {
        setLocationPermission('denied');
        setLoading(false);
      }
    }
  }, [locationPermission]);

  const getDayColor = (day: string) => {
    const today = new Date().toLocaleDateString('en-US', { weekday: 'short' });
    return day === today ? 'bg-teal-600 text-white' : 'bg-teal-50 text-teal-700';
  };
  
  const getNext7Days = () => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      days.push(date);
    }
    return days;
  };
  
  const handleBookAppointment = (doctor: Doctor) => {
    setSelectedDoctor(doctor);
    setShowBookingModal(true);
  };
  
  const confirmBooking = () => {
    if (!selectedSlot) {
      alert('Please select a time slot');
      return;
    }
    
    alert(`${t.bookingSuccess}\n\n${t.bookingMessage}\n\nDoctor: ${selectedDoctor?.name}\nDate: ${selectedDate.toLocaleDateString()}\nTime: ${selectedSlot}`);
    setShowBookingModal(false);
    setSelectedDoctor(null);
    setSelectedSlot('');
    setPatientNotes('');
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-gray-50">
      {/* Top App Bar */}
      <div className="sticky top-0 z-10 flex items-center bg-white/95 backdrop-blur-sm p-4 pb-3 border-b border-gray-200 shadow-sm">
        <button
          onClick={() => navigate(-1)}
          className="text-gray-900 flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-gray-100"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1 className="text-gray-900 text-lg font-bold font-heading leading-tight tracking-tight flex-1 text-center pr-10">
          {t.nearbySpecialists}
        </h1>
      </div>

      <main className="flex-1 p-4 space-y-4 pb-6">
        {/* Location Status */}
        {locationPermission === 'denied' && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
            <span className="material-symbols-outlined text-amber-600 text-2xl">location_off</span>
            <div>
              <p className="text-gray-900 font-semibold text-sm">{t.locationDenied}</p>
              <p className="text-gray-600 text-xs mt-1">
                {t.enableLocation}
              </p>
            </div>
          </div>
        )}

        {locationPermission === 'granted' && userLocation && (
          <div className="bg-teal-50 border border-teal-200 rounded-xl p-3 flex items-start gap-3">
            <span className="material-symbols-outlined text-teal-600">location_on</span>
            <div className="flex-1">
              <p className="text-gray-900 font-semibold text-sm">📍 {t.youAreHere}</p>
              <p className="text-gray-600 text-xs mt-1">{userLocation.address}</p>
              <p className="text-teal-600 text-xs mt-1">
                Lat: {userLocation.lat.toFixed(4)}, Lng: {userLocation.lng.toFixed(4)}
              </p>
            </div>
          </div>
        )}
        
        {loading && (
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex items-center justify-center gap-3">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-teal-600"></div>
            <span className="text-gray-600 text-sm">{t.gettingLocation}</span>
          </div>
        )}

        {/* Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          <button className="px-4 py-2 rounded-full bg-teal-600 text-white text-sm font-medium whitespace-nowrap shadow-sm">
            {t.allSpecialists}
          </button>
          <button className="px-4 py-2 rounded-full bg-white border border-gray-200 text-gray-700 text-sm font-medium whitespace-nowrap hover:border-teal-300">
            {t.pulmonologist}
          </button>
          <button className="px-4 py-2 rounded-full bg-white border border-gray-200 text-gray-700 text-sm font-medium whitespace-nowrap hover:border-teal-300">
            {t.availableNow}
          </button>
          <button className="px-4 py-2 rounded-full bg-white border border-gray-200 text-gray-700 text-sm font-medium whitespace-nowrap hover:border-teal-300">
            {t.topRated}
          </button>
        </div>

        {/* Doctors List */}
        <div className="space-y-4">
          {doctors.map((doctor) => (
            <div
              key={doctor.id}
              className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all"
            >
              {/* Doctor Header */}
              <div className="flex items-start gap-4">
                <div className="flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-50 to-cyan-50 text-4xl border border-teal-100">
                  {doctor.image}
                </div>
                <div className="flex-1">
                  <h3 className="text-gray-900 font-bold text-base">{doctor.name}</h3>
                  <p className="text-teal-600 text-sm font-medium mt-0.5">{doctor.specialization}</p>
                  <div className="flex items-center gap-4 mt-2">
                    <div className="flex items-center gap-1 bg-amber-50 px-2 py-1 rounded-full">
                      <span className="material-symbols-outlined text-amber-500 text-sm">star</span>
                      <span className="text-gray-900 text-xs font-bold">{doctor.rating}</span>
                    </div>
                    <span className="text-gray-500 text-xs">•</span>
                    <span className="text-gray-600 text-sm">{doctor.experience}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end">
                  <div className="bg-purple-50 px-2 py-1 rounded-lg">
                    <span className="text-purple-700 text-xs font-bold">{doctor.distance}</span>
                  </div>
                  <span className="text-gray-500 text-xs mt-1">{t.away}</span>
                </div>
              </div>

              {/* Hospital & Timing */}
              <div className="mt-4 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-teal-600 text-sm">local_hospital</span>
                  <span className="text-gray-700 text-sm">{doctor.hospital}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-teal-600 text-sm">schedule</span>
                  <span className="text-gray-700 text-sm">{doctor.timing}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-emerald-600 text-sm">payments</span>
                  <span className="text-gray-700 text-sm font-semibold">{doctor.consultationFee}</span>
                </div>
              </div>

              {/* Availability Days */}
              <div className="mt-4">
                <p className="text-gray-600 text-xs mb-2 font-medium">{t.availableDays}:</p>
                <div className="flex gap-2">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                    <div
                      key={day}
                      className={`flex size-9 items-center justify-center rounded-lg text-xs font-bold transition-all ${
                        doctor.availability.includes(day)
                          ? getDayColor(day)
                          : 'bg-gray-100 text-gray-300'
                      }`}
                    >
                      {day[0]}
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => handleBookAppointment(doctor)}
                  className="flex-1 flex items-center justify-center gap-2 h-11 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors shadow-sm"
                >
                  <span className="material-symbols-outlined text-lg">calendar_month</span>
                  {t.bookAppointment}
                </button>
                <button
                  onClick={() => window.open(`tel:${doctor.phone}`)}
                  className="flex items-center justify-center h-11 w-11 rounded-xl bg-emerald-50 border-2 border-emerald-200 text-emerald-600 hover:bg-emerald-100 transition-colors"
                  title={t.callNow}
                >
                  <span className="material-symbols-outlined text-lg">call</span>
                </button>
                <button
                  onClick={() => {
                    // If doctor has coordinates and we have user location, use directions API
                    if (doctor.lat && doctor.lng && userLocation) {
                      const url = googleMapsService.getDirectionsUrl(
                        userLocation.lat,
                        userLocation.lng,
                        doctor.lat,
                        doctor.lng
                      );
                      window.open(url, '_blank');
                    } else {
                      // Fallback to address search
                      window.open(`https://maps.google.com/?q=${encodeURIComponent(doctor.address)}`, '_blank');
                    }
                  }}
                  className="flex items-center justify-center h-11 w-11 rounded-xl bg-blue-50 border-2 border-blue-200 text-blue-600 hover:bg-blue-100 transition-colors"
                  title={t.getDirections}
                >
                  <span className="material-symbols-outlined text-lg">directions</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Appointment Booking Modal */}
      {showBookingModal && selectedDoctor && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/60" onClick={() => setShowBookingModal(false)}>
          <div
            className="w-full rounded-t-3xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="sticky top-0 bg-gradient-to-r from-teal-600 to-cyan-600 p-5 flex items-center justify-between rounded-t-3xl">
              <div className="flex items-center gap-3">
                <div className="flex size-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm text-2xl">
                  {selectedDoctor.image}
                </div>
                <div>
                  <h2 className="text-white text-lg font-bold">{t.bookingTitle}</h2>
                  <p className="text-teal-50 text-sm">{selectedDoctor.name}</p>
                </div>
              </div>
              <button
                onClick={() => setShowBookingModal(false)}
                className="flex size-10 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-colors"
              >
                <span className="material-symbols-outlined text-white">close</span>
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {/* Select Date */}
              <div>
                <label className="flex items-center gap-2 text-gray-900 font-semibold text-sm mb-3">
                  <span className="material-symbols-outlined text-teal-600">calendar_today</span>
                  {t.selectDate}
                </label>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {getNext7Days().map((date, index) => {
                    const isSelected = selectedDate.toDateString() === date.toDateString();
                    return (
                      <button
                        key={index}
                        onClick={() => setSelectedDate(date)}
                        className={`flex flex-col items-center justify-center min-w-[70px] h-20 rounded-xl transition-all ${
                          isSelected
                            ? 'bg-gradient-to-br from-teal-600 to-cyan-600 text-white shadow-lg scale-105'
                            : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border-2 border-gray-200'
                        }`}
                      >
                        <span className={`text-xs font-medium ${isSelected ? 'text-teal-100' : 'text-gray-500'}`}>
                          {date.toLocaleDateString('en-US', { weekday: 'short' })}
                        </span>
                        <span className="text-2xl font-bold mt-1">
                          {date.getDate()}
                        </span>
                        <span className={`text-xs ${isSelected ? 'text-teal-100' : 'text-gray-500'}`}>
                          {date.toLocaleDateString('en-US', { month: 'short' })}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Select Time Slot */}
              <div>
                <label className="flex items-center gap-2 text-gray-900 font-semibold text-sm mb-3">
                  <span className="material-symbols-outlined text-teal-600">schedule</span>
                  {t.selectTime}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {timeSlots.map((slot, index) => (
                    <button
                      key={index}
                      onClick={() => slot.available && setSelectedSlot(slot.time)}
                      disabled={!slot.available}
                      className={`py-3 px-2 rounded-lg text-sm font-medium transition-all ${
                        selectedSlot === slot.time
                          ? 'bg-teal-600 text-white shadow-md'
                          : slot.available
                          ? 'bg-teal-50 text-teal-700 hover:bg-teal-100 border-2 border-teal-200'
                          : 'bg-gray-100 text-gray-400 cursor-not-allowed line-through'
                      }`}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
              </div>

              {/* Additional Notes */}
              <div>
                <label className="flex items-center gap-2 text-gray-900 font-semibold text-sm mb-3">
                  <span className="material-symbols-outlined text-teal-600">notes</span>
                  {t.additionalNotes}
                </label>
                <textarea
                  value={patientNotes}
                  onChange={(e) => setPatientNotes(e.target.value)}
                  placeholder={t.notesPlaceholder}
                  rows={4}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-teal-600 focus:outline-none resize-none text-sm"
                />
              </div>

              {/* Booking Summary */}
              <div className="bg-gradient-to-br from-teal-50 to-cyan-50 border-2 border-teal-200 rounded-xl p-4 space-y-2">
                <h3 className="text-gray-900 font-bold text-sm mb-3">Booking Summary</h3>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Doctor:</span>
                  <span className="text-gray-900 font-semibold">{selectedDoctor.name}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Date:</span>
                  <span className="text-gray-900 font-semibold">{selectedDate.toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Time:</span>
                  <span className="text-gray-900 font-semibold">{selectedSlot || 'Not selected'}</span>
                </div>
                <div className="flex justify-between text-sm pt-2 border-t border-teal-200">
                  <span className="text-gray-600">{t.consultationFee}:</span>
                  <span className="text-emerald-600 font-bold text-lg">{selectedDoctor.consultationFee}</span>
                </div>
              </div>

              {/* Confirm Button */}
              <button
                onClick={confirmBooking}
                disabled={!selectedSlot}
                className={`w-full h-14 rounded-xl font-bold text-base transition-all ${
                  selectedSlot
                    ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white hover:shadow-lg hover:scale-[1.02]'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                {t.confirmBooking}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NearbyDoctors;
