import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { clientApi, bookingApi } from '../../services/api';
import { SERVICE_CATEGORIES } from '../../utils/constants';
import {
  Calendar,
  MapPin,
  DollarSign,
  ClipboardList
} from 'lucide-react';

const initialFormState = {
  contractorId: '',
  serviceCategory: '',
  serviceDescription: '',
  priceType: 'fixed',
  price: '',
  scheduledDate: '',
  scheduledTime: '',
  estimatedDuration: '',
  addressStreet: '',
  addressCity: '',
  addressState: '',
  addressZip: '',
  notes: '',
  totalAmount: ''
};

const PostJob = () => {
  const [formData, setFormData] = useState(initialFormState);
  const [contractors, setContractors] = useState([]);
  const [contractorsLoading, setContractorsLoading] = useState(true);
  const [contractorError, setContractorError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const fetchSavedContractors = async () => {
      try {
        setContractorsLoading(true);
        const saved = await clientApi.getSavedContractors();
        setContractors(saved || []);
      } catch (error) {
        const message = error.response?.data?.message || error.message || 'Failed to load saved contractors';
        setContractorError(message);
      } finally {
        setContractorsLoading(false);
      }
    };

    fetchSavedContractors();
  }, []);

  useEffect(() => {
    if (location.state?.contractorId) {
      setFormData((prev) => ({
        ...prev,
        contractorId: location.state.contractorId,
        serviceCategory: location.state.serviceCategory || prev.serviceCategory
      }));
    }
  }, [location.state]);

  const contractorOptions = useMemo(() => {
    return contractors.map((contractor) => {
      const ratingValue = typeof contractor.rating === 'number'
        ? contractor.rating
        : contractor.rating?.average;
      return {
        id: contractor.id || contractor._id,
        name:
          contractor.name ||
          contractor.businessName ||
          `${contractor.firstName || ''} ${contractor.lastName || ''}`.trim() ||
          'Contractor',
        services: contractor.services || [],
        rating: ratingValue,
        hourlyRate: contractor.hourlyRate || contractor.services?.[0]?.price
      };
    });
  }, [contractors]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!formData.contractorId) {
      toast.error('Please select a contractor');
      return;
    }
    if (!formData.serviceCategory || !formData.serviceDescription) {
      toast.error('Please provide service details');
      return;
    }
    if (!formData.scheduledDate || !formData.scheduledTime) {
      toast.error('Please provide schedule details');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        contractorId: formData.contractorId,
        serviceDetails: {
          category: formData.serviceCategory,
          description: formData.serviceDescription,
          price: Number(formData.price || formData.totalAmount),
          priceType: formData.priceType || 'fixed'
        },
        scheduledDate: formData.scheduledDate,
        scheduledTime: formData.scheduledTime,
        estimatedDuration: formData.estimatedDuration,
        clientAddress: {
          street: formData.addressStreet,
          city: formData.addressCity,
          state: formData.addressState,
          zipCode: formData.addressZip
        },
        notes: formData.notes,
        totalAmount: Number(formData.totalAmount || formData.price || 0)
      };

      await bookingApi.create(payload);
      toast.success('Job posted successfully!');
      setFormData(initialFormState);
      navigate('/bookings');
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Failed to post job';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-secondary-50 py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <p className="text-sm text-blue-600 font-semibold mb-2">Post a Job</p>
          <h1 className="text-3xl font-bold text-gray-900 mb-3">Submit a new service request</h1>
          <p className="text-gray-600">
            Fill out the details below and the selected contractor will receive your request immediately.
            You can monitor progress from your bookings dashboard.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow border border-gray-100 p-6">
          <form onSubmit={handleSubmit} className="space-y-8">
            <section>
              <div className="flex items-center space-x-2 mb-4">
                <ClipboardList className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-semibold text-gray-900">Contractor & Service</h2>
              </div>

              {contractorsLoading ? (
                <p className="text-sm text-gray-500">Loading saved contractors...</p>
              ) : contractorError ? (
                <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg p-3">
                  {contractorError}
                </div>
              ) : contractorOptions.length === 0 ? (
                <div className="text-sm text-gray-600 bg-blue-50 border border-blue-100 rounded-lg p-3">
                  You currently have no saved contractors. Save a contractor first to send them a job request.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select contractor
                    </label>
                    <select
                      name="contractorId"
                      value={formData.contractorId}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Choose contractor</option>
                      {contractorOptions.map((contractor) => (
                        <option key={contractor.id} value={contractor.id}>
                          {contractor.name} {contractor.rating ? `(${contractor.rating.toFixed(1)}★)` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Service category
                    </label>
                    <select
                      name="serviceCategory"
                      value={formData.serviceCategory}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select service</option>
                      {SERVICE_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Service description
                    </label>
                    <textarea
                      name="serviceDescription"
                      value={formData.serviceDescription}
                      onChange={handleChange}
                      required
                      rows={3}
                      placeholder="Describe the work that needs to be done"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              )}
            </section>

            <section>
              <div className="flex items-center space-x-2 mb-4">
                <Calendar className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-semibold text-gray-900">Schedule Details</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Preferred date
                  </label>
                  <input
                    type="date"
                    name="scheduledDate"
                    value={formData.scheduledDate}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Preferred time
                  </label>
                  <input
                    type="time"
                    name="scheduledTime"
                    value={formData.scheduledTime}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Estimated duration (hours)
                  </label>
                  <input
                    type="number"
                    name="estimatedDuration"
                    min="0"
                    value={formData.estimatedDuration}
                    onChange={handleChange}
                    placeholder="e.g. 2"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </section>

            <section>
              <div className="flex items-center space-x-2 mb-4">
                <MapPin className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-semibold text-gray-900">Service Location</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Street address
                  </label>
                  <input
                    type="text"
                    name="addressStreet"
                    value={formData.addressStreet}
                    onChange={handleChange}
                    placeholder="123 Main Street"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    City
                  </label>
                  <input
                    type="text"
                    name="addressCity"
                    value={formData.addressCity}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    State/Province
                  </label>
                  <input
                    type="text"
                    name="addressState"
                    value={formData.addressState}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    ZIP/Postal code
                  </label>
                  <input
                    type="text"
                    name="addressZip"
                    value={formData.addressZip}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </section>

            <section>
              <div className="flex items-center space-x-2 mb-4">
                <DollarSign className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-semibold text-gray-900">Budget</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Price type
                  </label>
                  <select
                    name="priceType"
                    value={formData.priceType}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="fixed">Fixed</option>
                    <option value="hourly">Hourly</option>
                    <option value="daily">Daily</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Price ({formData.priceType})
                  </label>
                  <input
                    type="number"
                    min="0"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    placeholder="e.g. 150"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Total budget
                  </label>
                  <input
                    type="number"
                    min="0"
                    name="totalAmount"
                    value={formData.totalAmount}
                    onChange={handleChange}
                    placeholder="e.g. 300"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </section>

            <section>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Additional notes
              </label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows={4}
                placeholder="Share any additional information or access instructions"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </section>

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setFormData(initialFormState)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                disabled={submitting}
              >
                Clear
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Posting...' : 'Submit Request'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PostJob;
