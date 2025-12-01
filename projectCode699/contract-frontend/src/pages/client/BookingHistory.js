import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, MapPin, Star, MessageCircle, Phone } from 'lucide-react';
import { clientApi } from '../../services/api';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All status' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' }
];

const BookingHistory = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await clientApi.getBookings();
        const data = response?.bookings || response || [];
        setBookings(data);
      } catch (err) {
        const message = err.response?.data?.message || err.message || 'Failed to load bookings';
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, []);

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const matchesStatus =
        statusFilter === 'all' ? true : booking.status?.toLowerCase() === statusFilter;
      const target = `${booking.description || ''} ${booking.contractor?.name || ''}`.toLowerCase();
      const matchesSearch = target.includes(searchTerm.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [bookings, statusFilter, searchTerm]);

  const getStatusStyles = (status = '') => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-700';
      case 'in_progress':
        return 'bg-purple-100 text-purple-700';
      case 'completed':
        return 'bg-green-100 text-green-700';
      case 'cancelled':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="min-h-screen bg-secondary-50 py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="text-sm text-blue-600 font-semibold">Booking History</p>
              <h1 className="text-3xl font-bold text-secondary-900 mt-1">
                Manage your bookings and track progress
              </h1>
              <p className="text-secondary-600 mt-2">
                View scheduled, ongoing, and completed services. Contact contractors or leave reviews.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-2">
                Filter by status
              </label>
              <select
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-secondary-700 mb-2">
                Search
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by service or contractor name"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-100 text-red-700 rounded-lg p-4 text-sm mb-6">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 animate-pulse">
                <div className="h-5 bg-gray-200 rounded w-1/3 mb-4" />
                <div className="space-y-2">
                  <div className="h-3 bg-gray-100 rounded w-full" />
                  <div className="h-3 bg-gray-100 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center">
            <h3 className="text-xl font-semibold text-secondary-900 mb-2">No bookings found</h3>
            <p className="text-secondary-600 mb-4">
              Try adjusting your filters or book a new service to see it here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((booking) => {
              const contractor = booking.contractor || {};
              const statusLabel = booking.status?.replace('_', ' ') || 'Pending';
              return (
                <div key={booking.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-4 gap-3">
                    <div>
                      <h3 className="text-xl font-semibold text-secondary-900">
                        {booking.description || 'Service booking'}
                      </h3>
                      <p className="text-sm text-secondary-600">
                        {contractor.name || 'Contractor'} &bull; {contractor.service || 'General service'}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusStyles(booking.status)}`}>
                      {statusLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-secondary-600">
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 mr-2" />
                      <div>
                        <div className="font-medium">Scheduled</div>
                        <div>{booking.scheduledDate ? new Date(booking.scheduledDate).toLocaleDateString() : 'Date TBD'}</div>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <Clock className="h-4 w-4 mr-2" />
                      <div>
                        <div className="font-medium">Duration</div>
                        <div>{booking.estimatedDuration || 'N/A'}</div>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <MapPin className="h-4 w-4 mr-2" />
                      <div>
                        <div className="font-medium">Location</div>
                        <div>{booking.location || 'Not specified'}</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mt-4 gap-4">
                    <div className="flex items-center space-x-3 text-secondary-600">
                      <div className="flex items-center">
                        <Star className="h-4 w-4 text-yellow-400 fill-current mr-1" />
                        <span>{contractor.rating || 0} rating</span>
                      </div>
                      <div className="font-semibold text-secondary-900">${booking.price || booking.totalAmount || '0'}</div>
                    </div>

                    <div className="flex space-x-3">
                      <button className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center">
                        <MessageCircle className="h-4 w-4 mr-2" />
                        Message
                      </button>
                      <button className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center">
                        <Phone className="h-4 w-4 mr-2" />
                        Call
                      </button>
                      {booking.status === 'completed' && (
                        <button className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                          Leave Review
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingHistory;
