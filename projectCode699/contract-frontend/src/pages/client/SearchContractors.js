import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  Star,
  MapPin,
  Briefcase,
  DollarSign,
  Clock,
  Shield
} from 'lucide-react';
import { clientApi } from '../../services/api';
import { SERVICE_CATEGORIES } from '../../utils/constants';

const DEFAULT_FILTERS = {
  search: '',
  service: 'all',
  minRating: '',
  minExperience: '',
  maxRate: ''
};

const SearchContractors = () => {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [contractors, setContractors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const navigate = useNavigate();

  const fetchContractors = async (params = filters) => {
    try {
      setLoading(true);
      setError(null);

      const requestParams = {};
      if (params.search) requestParams.search = params.search;
      if (params.service && params.service !== 'all') {
        requestParams.service = params.service;
      }
      if (params.minRating) requestParams.minRating = Number(params.minRating);
      if (params.minExperience) requestParams.minExperience = Number(params.minExperience);
      if (params.maxRate) requestParams.maxRate = Number(params.maxRate);

      const response = await clientApi.findContractors(requestParams);
      const contractorList = Array.isArray(response?.contractors)
        ? response.contractors
        : Array.isArray(response)
          ? response
          : [];
      setContractors(contractorList);
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Failed to fetch contractors';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContractors(DEFAULT_FILTERS);
  }, []);

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    fetchContractors(DEFAULT_FILTERS);
  };

  const serviceOptions = useMemo(() => ['all', ...SERVICE_CATEGORIES], []);

  const getInitials = (text = '') => {
    if (!text) return 'NA';
    return text
      .split(' ')
      .filter(Boolean)
      .map((word) => word[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  const handleSaveContractor = async (contractorId) => {
    try {
      setSavingId(contractorId);
      await clientApi.saveContractor(contractorId);
      toast.success('Contractor saved successfully');
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Failed to save contractor';
      toast.error(message);
    } finally {
      setSavingId(null);
    }
  };

  const handleContact = (contractor) => {
    navigate('/post-job', {
      state: {
        contractorId: contractor.id,
        serviceCategory: contractor.services?.[0]?.category || contractor.services?.[0] || '',
      }
    });
  };

  return (
    <div className="min-h-screen bg-secondary-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <p className="text-sm text-blue-600 font-semibold mb-2">Find Contractors</p>
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-3">
                Search for verified professionals
              </h1>
              <p className="text-gray-600 max-w-3xl">
                Browse vetted contractors by service, rating, experience, and budget. All professionals are
                verified and ready to help with your next project.
              </p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4 flex items-center space-x-3">
              <Shield className="h-10 w-10 text-blue-600" />
              <div>
                <p className="text-sm font-semibold text-gray-900">Verified Professionals</p>
                <p className="text-sm text-gray-500">Background checked & quality assured</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow p-6 mb-10 border border-gray-100">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search by name or skill
              </label>
              <input
                type="text"
                name="search"
                value={filters.search}
                onChange={handleInputChange}
                placeholder="eg. plumbing, Sarah, kitchen"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Service
              </label>
              <select
                name="service"
                value={filters.service}
                onChange={handleInputChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {serviceOptions.map((service) => (
                  <option key={service} value={service}>
                    {service === 'all' ? 'All services' : service}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Minimum rating
              </label>
              <select
                name="minRating"
                value={filters.minRating}
                onChange={handleInputChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Any rating</option>
                {[5, 4.5, 4, 3.5, 3].map((rating) => (
                  <option key={rating} value={rating}>
                    {rating} stars +
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Minimum experience (years)
              </label>
              <input
                type="number"
                name="minExperience"
                min="0"
                value={filters.minExperience}
                onChange={handleInputChange}
                placeholder="eg. 3"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Maximum hourly rate
              </label>
              <input
                type="number"
                name="maxRate"
                min="0"
                value={filters.maxRate}
                onChange={handleInputChange}
                placeholder="eg. 200"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mt-6 gap-4">
            <p className="text-sm text-gray-500">
              Use these filters to quickly narrow down to the right professional for your project.
            </p>
            <div className="flex space-x-3">
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => fetchContractors()}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold text-gray-900">Available Contractors</h2>
            {!loading && (
              <p className="text-sm text-gray-500">
                Showing {contractors.length} contractor{contractors.length === 1 ? '' : 's'}
              </p>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 animate-pulse">
                  <div className="h-5 bg-gray-200 rounded w-1/2 mb-4" />
                  <div className="space-y-2">
                    <div className="h-3 bg-gray-100 rounded w-full" />
                    <div className="h-3 bg-gray-100 rounded w-2/3" />
                    <div className="h-3 bg-gray-100 rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-100 rounded-xl p-4 text-red-700">
              {error}
            </div>
          ) : contractors.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No contractors match your filters
              </h3>
              <p className="text-gray-600 mb-4">
                Try adjusting your filters or search terms to find more professionals.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {contractors.map((contractor) => {
                const name = contractor.businessName || contractor.name || 'Contractor';
                const rating = typeof contractor.rating === 'number'
                  ? contractor.rating
                  : contractor.rating?.average || 0;
                const reviews = contractor.reviewCount || contractor.rating?.count || 0;
                const experience = contractor.experience || 0;
                const serviceList = contractor.services || [];
                const hourlyRate =
                  contractor.startingRate ??
                  contractor.hourlyRate ??
                  contractor.services?.[0]?.price ??
                  null;
                const jobsCompleted = contractor.completedJobs || 0;

                return (
                  <div key={contractor.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-start space-x-3">
                        <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                          {getInitials(name)}
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">{name}</h3>
                          <p className="text-sm text-gray-500">
                            {serviceList.slice(0, 2).map((service) => service.category || service).join(' • ') || 'General Services'}
                          </p>
                          <div className="flex items-center mt-1 space-x-2">
                            <div className="flex">
                              {[...Array(5)].map((_, ratingIndex) => (
                                <Star
                                  key={ratingIndex}
                                  className={`h-4 w-4 ${ratingIndex < Math.round(rating) ? 'text-yellow-400 fill-current' : 'text-gray-200'}`}
                                />
                              ))}
                            </div>
                            <span className="text-sm text-gray-600">{rating.toFixed(1)}</span>
                            <span className="text-sm text-gray-400">
                              ({reviews} reviews)
                            </span>
                          </div>
                        </div>
                      </div>
                      {contractor.isActive && (
                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                          Available
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4 text-sm text-gray-600">
                      <div className="flex items-center space-x-2">
                        <Briefcase className="h-4 w-4 text-blue-500" />
                        <span>{experience}+ yrs experience</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <DollarSign className="h-4 w-4 text-green-500" />
                        <span>
                          {hourlyRate ? `$${hourlyRate}/hr` : 'Rate on request'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <MapPin className="h-4 w-4 text-red-500" />
                        <span>{contractor.location || 'Location on request'}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Clock className="h-4 w-4 text-purple-500" />
                        <span>{jobsCompleted} jobs completed</span>
                      </div>
                    </div>

                    <div className="mt-auto flex items-center justify-between">
                      <div className="flex flex-wrap gap-2 text-xs">
                        {serviceList.slice(0, 3).map((service, idx) => (
                          <span key={idx} className="px-2 py-1 bg-blue-50 text-blue-700 rounded-full">
                            {service.category || service}
                          </span>
                        ))}
                      </div>
                      <div className="flex space-x-2">
                        <button
                          className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors disabled:opacity-50"
                          onClick={() => handleSaveContractor(contractor.id)}
                          disabled={savingId === contractor.id}
                        >
                          Save
                        </button>
                        <button
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors"
                          onClick={() => handleContact(contractor)}
                        >
                          Contact
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SearchContractors;
