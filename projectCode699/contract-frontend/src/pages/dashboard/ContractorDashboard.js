import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Calendar, DollarSign, Star, TrendingUp, Users, Clock, MapPin, 
  Phone, MessageCircle, CheckCircle, AlertCircle, XCircle, 
  Edit3, Eye, BarChart3, User, Settings, Briefcase, Award
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import useContractorApi from '../../hooks/useContractorApi';
import toast from 'react-hot-toast';

const ContractorDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboardData, setDashboardData] = useState({
    user: {},
    stats: {},
    jobRequests: [],
    activeJobs: [],
    recentReviews: []
  });
  const {
    loading,
    error,
    fetchDashboardData,
    fetchEarningsData,
    respondToJob,
    updateJobStatus
  } = useContractorApi();
  const [earningsData, setEarningsData] = useState(null);
  const [earningsLoading, setEarningsLoading] = useState(true);
  const [earningsError, setEarningsError] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [jobActionId, setJobActionId] = useState(null);

  const reloadDashboard = async () => {
    try {
      const data = await fetchDashboardData();
      setDashboardData(data || {});
    } catch (err) {
      console.error('Failed to load contractor dashboard', err);
    }
  };

  useEffect(() => {
    reloadDashboard();
  }, [fetchDashboardData]);

  useEffect(() => {
    const loadEarnings = async () => {
      try {
        setEarningsLoading(true);
        setEarningsError(null);
        const data = await fetchEarningsData('month');
        setEarningsData(data || {});
      } catch (err) {
        console.error('Failed to load earnings data', err);
        const message = err.response?.data?.message || err.message || 'Failed to load earnings data';
        setEarningsError(message);
      } finally {
        setEarningsLoading(false);
      }
    };

    loadEarnings();
  }, [fetchEarningsData]);

  const stats = useMemo(() => ({
    totalEarnings: dashboardData?.stats?.totalEarnings || 0,
    monthlyEarnings: dashboardData?.stats?.monthlyEarnings || 0,
    completedJobs: dashboardData?.stats?.completedJobs || 0,
    activeJobs: dashboardData?.stats?.activeJobs || 0,
    averageRating: dashboardData?.stats?.averageRating || 0,
    totalReviews: dashboardData?.stats?.totalReviews || 0,
    responseRate: dashboardData?.stats?.responseRate || 0,
    repeatClients: dashboardData?.stats?.repeatClients || 0
  }), [dashboardData]);

  const dashboardUser = dashboardData?.user || {};
  const jobRequests = dashboardData?.jobRequests || [];
  const activeJobs = dashboardData?.activeJobs || [];
  const recentReviews = dashboardData?.recentReviews || [];
  const displayName = dashboardUser?.firstName || user?.firstName || 'Contractor';
  const transactions = earningsData?.transactions || [];
  const pendingAmount = earningsData?.pendingAmount || 0;
  const averagePerJob = earningsData?.averagePerJob || 0;
  const jobCount = earningsData?.jobCount || stats.completedJobs;
  const derivedAveragePerJob = averagePerJob || (stats.completedJobs ? stats.totalEarnings / stats.completedJobs : 0);

  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'high': return 'text-red-600 bg-red-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'low': return 'text-green-600 bg-green-100';
      default: return 'text-secondary-600 bg-secondary-100';
    }
  };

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

  const handleAcceptRequest = async (request) => {
    try {
      setActionLoadingId(request.id);
      await respondToJob(request.id, 'accept');
      toast.success('Job accepted and scheduled');
      setSelectedRequest(null);
      reloadDashboard();
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Failed to accept job';
      toast.error(message);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectRequest = async (request) => {
    if (!window.confirm('Are you sure you want to reject this job request?')) return;
    try {
      setActionLoadingId(request.id);
      await respondToJob(request.id, 'reject');
      toast.success('Job request dismissed');
      setSelectedRequest(null);
      reloadDashboard();
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Failed to update request';
      toast.error(message);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleViewDetails = (request) => {
    setSelectedRequest(request);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJobStatusChange = async (job, nextStatus, successMessage) => {
    try {
      setJobActionId(job.id);
      await updateJobStatus(job.id, nextStatus);
      toast.success(successMessage);
      reloadDashboard();
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Failed to update job status';
      toast.error(message);
    } finally {
      setJobActionId(null);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled': return 'text-blue-600 bg-blue-100';
      case 'in_progress': return 'text-purple-600 bg-purple-100';
      case 'pending_approval': return 'text-yellow-600 bg-yellow-100';
      case 'completed': return 'text-green-600 bg-green-100';
      default: return 'text-secondary-600 bg-secondary-100';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'scheduled': return <Calendar className="h-4 w-4" />;
      case 'in_progress': return <Clock className="h-4 w-4" />;
      case 'pending_approval': return <AlertCircle className="h-4 w-4" />;
      case 'completed': return <CheckCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const renderStars = (rating) => {
    return [...Array(5)].map((_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < Math.floor(rating) 
            ? 'text-yellow-400 fill-current' 
            : 'text-secondary-300'
        }`}
      />
    ));
  };

  const renderOverviewTab = () => (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-xl p-8 text-white">
        <h1 className="text-2xl font-bold mb-2">
          Welcome back, {displayName}!
        </h1>
        <p className="text-primary-100 mb-6">
          Here's an overview of your business performance and upcoming opportunities.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg p-4 transition-colors">
            <DollarSign className="h-6 w-6 mb-2" />
            <div className="font-semibold">${stats.monthlyEarnings}</div>
            <div className="text-sm text-primary-100">This month's earnings</div>
          </div>
          
          <div className="bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg p-4 transition-colors">
            <Star className="h-6 w-6 mb-2" />
            <div className="font-semibold">{stats.averageRating}/5.0</div>
            <div className="text-sm text-primary-100">Average rating</div>
          </div>
          
          <div className="bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg p-4 transition-colors">
            <Users className="h-6 w-6 mb-2" />
            <div className="font-semibold">{jobRequests.length}</div>
            <div className="text-sm text-primary-100">New job requests</div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-custom">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-secondary-600">Total Earnings</p>
              <p className="text-2xl font-bold text-secondary-900">${stats.totalEarnings.toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <DollarSign className="h-6 w-6 text-green-600" />
            </div>
          </div>
          <div className="mt-2 flex items-center text-sm text-green-600">
            <TrendingUp className="h-4 w-4 mr-1" />
            +12% from last month
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-custom">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-secondary-600">Completed Jobs</p>
              <p className="text-2xl font-bold text-secondary-900">{stats.completedJobs}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="h-6 w-6 text-blue-600" />
            </div>
          </div>
          <div className="mt-2 flex items-center text-sm text-blue-600">
            <TrendingUp className="h-4 w-4 mr-1" />
            +8 this month
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-custom">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-secondary-600">Average Rating</p>
              <p className="text-2xl font-bold text-secondary-900">{stats.averageRating}</p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <Star className="h-6 w-6 text-yellow-600" />
            </div>
          </div>
          <div className="mt-2 text-sm text-secondary-600">
            Based on {stats.totalReviews} reviews
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-custom">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-secondary-600">Response Rate</p>
              <p className="text-2xl font-bold text-secondary-900">{stats.responseRate}%</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <Clock className="h-6 w-6 text-purple-600" />
            </div>
          </div>
          <div className="mt-2 text-sm text-green-600">
            Excellent response time
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Jobs */}
        <div className="bg-white rounded-lg shadow-custom p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-secondary-900">Active Jobs</h2>
            <Link to="#" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              View All
            </Link>
          </div>

          <div className="space-y-4">
            {activeJobs.slice(0, 3).map((job) => (
              <div key={job.id} className="border rounded-lg p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-secondary-900">{job.title}</h3>
                    <p className="text-sm text-secondary-600">Client: {job.client.name}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center ${getStatusColor(job.status)}`}>
                    {getStatusIcon(job.status)}
                    <span className="ml-1 capitalize">{job.status.replace('_', ' ')}</span>
                  </span>
                </div>

                <div className="mb-3">
                  <div className="flex justify-between text-sm text-secondary-600 mb-1">
                    <span>Progress</span>
                    <span>{job.progress}%</span>
                  </div>
                  <div className="w-full bg-secondary-200 rounded-full h-2">
                    <div 
                      className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${job.progress}%` }}
                    ></div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-secondary-600">
                    Due: {new Date(job.estimatedCompletion).toLocaleDateString()}
                  </span>
                  <span className="font-semibold text-secondary-900">
                    ${job.payment}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Reviews */}
        <div className="bg-white rounded-lg shadow-custom p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-secondary-900">Recent Reviews</h2>
            <Link to="/profile" className="text-primary-600 hover:text-primary-700 text-sm font-medium">
              View All
            </Link>
          </div>

          <div className="space-y-4">
            {recentReviews.map((review) => (
              <div key={review.id} className="border-b pb-4 last:border-b-0">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="font-medium text-secondary-900">{review.clientName}</div>
                    <div className="text-sm text-secondary-600">{review.job} • {new Date(review.date).toLocaleDateString()}</div>
                  </div>
                  <div className="flex">
                    {renderStars(review.rating)}
                  </div>
                </div>
                <p className="text-secondary-700 text-sm">{review.comment}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderJobRequestsTab = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-secondary-900">Job Requests</h2>
        <div className="flex space-x-3">
          <select className="input-field text-sm">
            <option>All Categories</option>
            <option>Plumbing</option>
            <option>Electrical</option>
            <option>Carpentry</option>
          </select>
          <select className="input-field text-sm">
            <option>All Urgency</option>
            <option>High Priority</option>
            <option>Medium Priority</option>
            <option>Low Priority</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="bg-white rounded-lg shadow-custom p-6 animate-pulse">
              <div className="h-5 bg-secondary-200 rounded w-1/3 mb-4" />
              <div className="space-y-2">
                <div className="h-3 bg-secondary-100 rounded w-full" />
                <div className="h-3 bg-secondary-100 rounded w-2/3" />
                <div className="h-3 bg-secondary-100 rounded w-1/2" />
              </div>
            </div>
          ))
        ) : jobRequests.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow-custom">
            <div className="max-w-md mx-auto">
              <div className="w-16 h-16 bg-secondary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Briefcase className="h-8 w-8 text-secondary-500" />
              </div>
              <h3 className="text-xl font-semibold text-secondary-900 mb-2">No job requests yet</h3>
              <p className="text-secondary-600 mb-6">
                New job requests will appear here. Keep your profile updated to attract more clients.
              </p>
              <Link to="/profile" className="btn-primary">
                Update Profile
              </Link>
            </div>
          </div>
        ) : (
          jobRequests.map((request) => {
            const client = request.client || {};
            const clientName = client.name || 'Client';
            const clientAvatar = client.avatar || getInitials(clientName);
            const clientLocation = client.location || 'Location TBD';
            const clientRating = client.rating || 0;
            const urgency = request.urgency || 'medium';
            const preferredDate = request.preferredDate
              ? new Date(request.preferredDate).toLocaleDateString()
              : 'Flexible';
            const budget = request.budget || request.quote || 'Negotiable';
            const postedTime = request.postedTime || 'Recently';
            const distance = request.distance || 'n/a';

            return (
              <div key={request.id} className="bg-white rounded-lg shadow-custom p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start space-x-4">
                    <div className="w-12 h-12 bg-primary-600 rounded-full flex items-center justify-center text-white font-semibold">
                      {clientAvatar}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-xl font-semibold text-secondary-900">{request.title || 'New job request'}</h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${getUrgencyColor(urgency)}`}>
                          {urgency} priority
                        </span>
                      </div>
                      
                      <div className="flex items-center space-x-4 text-sm text-secondary-600 mb-3">
                        <span className="flex items-center">
                          <User className="h-4 w-4 mr-1" />
                          {clientName}
                        </span>
                        <span className="flex items-center">
                          <MapPin className="h-4 w-4 mr-1" />
                          {clientLocation} ({distance})
                        </span>
                        <span className="flex items-center">
                          <Star className="h-4 w-4 mr-1 text-yellow-400 fill-current" />
                          {clientRating.toFixed(1)}
                        </span>
                      </div>
                      
                      <p className="text-secondary-700 mb-4">{request.description || 'No description provided'}</p>
                      
                      <div className="grid grid-cols-3 gap-4 text-sm text-secondary-600">
                        <div>
                          <span className="font-medium">Budget:</span><br />
                          {budget}
                        </div>
                        <div>
                          <span className="font-medium">Preferred Date:</span><br />
                          {preferredDate}
                        </div>
                        <div>
                          <span className="font-medium">Posted:</span><br />
                          {postedTime}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col space-y-2">
                    <button
                      className="btn-primary text-sm disabled:opacity-50"
                      onClick={() => handleAcceptRequest(request)}
                      disabled={actionLoadingId === request.id}
                    >
                      {actionLoadingId === request.id ? 'Processing...' : 'Accept Job'}
                    </button>
                    <button
                      className="btn-secondary text-sm"
                      onClick={() => handleViewDetails(request)}
                    >
                      View Details
                    </button>
                    <button
                      className="text-secondary-600 hover:text-secondary-800 text-sm disabled:opacity-50"
                      onClick={() => handleRejectRequest(request)}
                      disabled={actionLoadingId === request.id}
                    >
                      Not Interested
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  const renderJobsTab = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-secondary-900">My Jobs</h2>
        <div className="flex space-x-3">
          <select className="input-field text-sm">
            <option>All Status</option>
            <option>Scheduled</option>
            <option>In Progress</option>
            <option>Pending Approval</option>
            <option>Completed</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="bg-white rounded-lg shadow-custom p-6 animate-pulse">
              <div className="h-5 bg-secondary-200 rounded w-1/3 mb-4" />
              <div className="space-y-2">
                <div className="h-3 bg-secondary-100 rounded w-full" />
                <div className="h-3 bg-secondary-100 rounded w-2/3" />
                <div className="h-3 bg-secondary-100 rounded w-1/2" />
              </div>
            </div>
          ))
        ) : activeJobs.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow-custom">
            <div className="w-16 h-16 bg-secondary-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock className="h-8 w-8 text-secondary-500" />
            </div>
            <h3 className="text-xl font-semibold text-secondary-900 mb-2">No active jobs</h3>
            <p className="text-secondary-600">
              When you accept a job, it will appear here so you can track progress.
            </p>
          </div>
        ) : (
          activeJobs.map((job) => {
            const client = job.client || {};
            const clientName = client.name || 'Client';
            const clientAvatar = client.avatar || getInitials(clientName);
            const clientPhone = client.phone || 'N/A';
            const scheduledDate = job.scheduledDate
              ? new Date(job.scheduledDate).toLocaleDateString()
              : 'TBD';
            const estimatedCompletion = job.estimatedCompletion
              ? new Date(job.estimatedCompletion).toLocaleDateString()
              : 'TBD';
            const paymentAmount = job.payment || job.totalAmount || 0;
            const progress = job.progress ?? (job.status === 'completed' ? 100 : job.status === 'scheduled' ? 25 : job.status === 'in_progress' ? 50 : 0);

            return (
              <div key={job.id} className="bg-white rounded-lg shadow-custom p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4 flex-1">
                    <div className="w-12 h-12 bg-primary-600 rounded-full flex items-center justify-center text-white font-semibold">
                      {clientAvatar}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-xl font-semibold text-secondary-900">{job.title || 'Job detail'}</h3>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center ${getStatusColor(job.status)}`}>
                          {getStatusIcon(job.status)}
                          <span className="ml-1 capitalize">{job.status?.replace('_', ' ') || 'pending'}</span>
                        </span>
                      </div>
                      
                      <p className="text-secondary-600 mb-3">Client: {clientName}</p>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-secondary-600 mb-4">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-2" />
                          <span>{scheduledDate}</span>
                        </div>
                        <div className="flex items-center">
                          <Clock className="h-4 w-4 mr-2" />
                          <span>Due: {estimatedCompletion}</span>
                        </div>
                        <div className="flex items-center">
                          <DollarSign className="h-4 w-4 mr-2" />
                          <span>${paymentAmount}</span>
                        </div>
                        <div className="flex items-center">
                          <Phone className="h-4 w-4 mr-2" />
                          <span>{clientPhone}</span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="mb-4">
                        <div className="flex justify-between text-sm text-secondary-600 mb-1">
                          <span>Progress</span>
                          <span>{progress}%</span>
                        </div>
                        <div className="w-full bg-secondary-200 rounded-full h-2">
                          <div 
                            className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${progress}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col space-y-2 ml-4">
                    <button className="btn-secondary text-sm flex items-center">
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Message
                    </button>
                    <button className="btn-secondary text-sm flex items-center">
                      <Phone className="h-4 w-4 mr-2" />
                      Call
                    </button>
                    {job.status === 'scheduled' && (
                      <button
                        className="btn-primary text-sm disabled:opacity-50"
                        onClick={() => handleJobStatusChange(job, 'in_progress', 'Job marked as in progress')}
                        disabled={jobActionId === job.id}
                      >
                        {jobActionId === job.id ? 'Updating...' : 'Start Job'}
                      </button>
                    )}
                    {job.status === 'in_progress' && (
                      <button
                        className="btn-primary text-sm disabled:opacity-50"
                        onClick={() => handleJobStatusChange(job, 'completed', 'Job marked as completed')}
                        disabled={jobActionId === job.id}
                      >
                        {jobActionId === job.id ? 'Updating...' : 'Mark Completed'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  const renderEarningsTab = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-secondary-900">Earnings</h2>
        <div className="flex space-x-3">
          <select className="input-field text-sm">
            <option>This Month</option>
            <option>Last Month</option>
            <option>Last 3 Months</option>
            <option>This Year</option>
          </select>
        </div>
      </div>

      {/* Earnings Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-custom">
          <div className="text-center">
            <p className="text-sm font-medium text-secondary-600">Total Earnings</p>
            <p className="text-3xl font-bold text-primary-600">${stats.totalEarnings.toLocaleString()}</p>
            <p className="text-sm text-green-600 mt-1">+15% from last month</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-custom">
          <div className="text-center">
            <p className="text-sm font-medium text-secondary-600">This Month</p>
            <p className="text-3xl font-bold text-secondary-900">${stats.monthlyEarnings.toLocaleString()}</p>
            <p className="text-sm text-secondary-600 mt-1">From {jobCount} jobs</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-custom">
          <div className="text-center">
            <p className="text-sm font-medium text-secondary-600">Average per Job</p>
            <p className="text-3xl font-bold text-secondary-900">
              ${Number.isFinite(derivedAveragePerJob) ? Math.round(derivedAveragePerJob) : 0}
            </p>
            <p className="text-sm text-blue-600 mt-1">Updated from recent jobs</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-custom">
          <div className="text-center">
            <p className="text-sm font-medium text-secondary-600">Pending</p>
            <p className="text-3xl font-bold text-yellow-600">${pendingAmount.toLocaleString()}</p>
            <p className="text-sm text-secondary-600 mt-1">Awaiting payment</p>
          </div>
        </div>
      </div>

      {/* Earnings Chart Placeholder */}
      <div className="bg-white rounded-lg shadow-custom p-6">
        <h3 className="text-lg font-semibold text-secondary-900 mb-4">Earnings Overview</h3>
        <div className="h-64 bg-secondary-50 rounded-lg flex items-center justify-center">
          <div className="text-center">
            <BarChart3 className="h-12 w-12 text-secondary-400 mx-auto mb-2" />
            <p className="text-secondary-600">Earnings chart will be displayed here</p>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-lg shadow-custom p-6">
        <h3 className="text-lg font-semibold text-secondary-900 mb-4">Recent Transactions</h3>
        {earningsError && (
          <div className="mb-4 bg-red-50 border border-red-100 text-red-700 rounded-lg p-3 text-sm">
            {earningsError}
          </div>
        )}
        <div className="space-y-4">
          {earningsLoading ? (
            Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex items-center justify-between p-4 border rounded-lg animate-pulse">
                <div className="w-1/2">
                  <div className="h-4 bg-secondary-200 rounded w-2/3 mb-2" />
                  <div className="h-3 bg-secondary-100 rounded w-1/2" />
                </div>
                <div className="w-24 h-4 bg-secondary-200 rounded" />
              </div>
            ))
          ) : transactions.length === 0 ? (
            <p className="text-sm text-secondary-600">
              No transactions recorded yet. Completed jobs will show up here with payment details.
            </p>
          ) : (
            transactions.map((transaction) => (
              <div key={transaction.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h4 className="font-medium text-secondary-900">{transaction.job || 'Service job'}</h4>
                  <p className="text-sm text-secondary-600">Client: {transaction.client}</p>
                  <p className="text-xs text-secondary-500">
                    {transaction.date ? new Date(transaction.date).toLocaleDateString() : 'Recently'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold text-secondary-900">${transaction.amount}</p>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    transaction.status === 'paid' || transaction.status === 'completed'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {transaction.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  const renderProfileTab = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-secondary-900">Profile Management</h2>
        <Link to="/profile" className="btn-primary flex items-center">
          <Edit3 className="h-4 w-4 mr-2" />
          Edit Profile
        </Link>
      </div>

      {/* Profile Overview */}
      <div className="bg-white rounded-lg shadow-custom p-6">
        <div className="flex items-center space-x-6 mb-6">
          <div className="w-20 h-20 bg-primary-600 rounded-full flex items-center justify-center text-white font-bold text-2xl">
            {(dashboardUser?.firstName?.[0] || user?.firstName?.[0] || '')}
            {(dashboardUser?.lastName?.[0] || user?.lastName?.[0] || '')}
          </div>
          <div>
            <h3 className="text-2xl font-semibold text-secondary-900">
              {dashboardUser?.businessName || user?.businessName || `${displayName} ${dashboardUser?.lastName || user?.lastName || ''}`}
            </h3>
            <p className="text-secondary-600">
              {dashboardUser?.services?.join(', ') || user?.services?.join(', ') || 'Professional Contractor'}
            </p>
            <div className="flex items-center mt-2">
              <div className="flex mr-3">
                {renderStars(stats.averageRating)}
              </div>
              <span className="text-sm text-secondary-600">
                {stats.averageRating} ({stats.totalReviews} reviews)
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-secondary-50 rounded-lg">
            <div className="text-2xl font-bold text-primary-600">{stats.completedJobs}</div>
            <div className="text-sm text-secondary-600">Jobs Completed</div>
          </div>
          <div className="text-center p-4 bg-secondary-50 rounded-lg">
            <div className="text-2xl font-bold text-primary-600">{stats.responseRate}%</div>
            <div className="text-sm text-secondary-600">Response Rate</div>
          </div>
          <div className="text-center p-4 bg-secondary-50 rounded-lg">
            <div className="text-2xl font-bold text-primary-600">{stats.repeatClients}%</div>
            <div className="text-sm text-secondary-600">Repeat Clients</div>
          </div>
          <div className="text-center p-4 bg-secondary-50 rounded-lg">
            <div className="text-2xl font-bold text-primary-600">{dashboardUser?.experience || user?.experience || '—'}</div>
            <div className="text-sm text-secondary-600">Years Experience</div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-custom p-6">
        <h3 className="text-lg font-semibold text-secondary-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link to="/profile" className="p-4 border rounded-lg hover:bg-secondary-50 transition-colors">
            <div className="flex items-center">
              <Edit3 className="h-6 w-6 text-primary-600 mr-3" />
              <div>
                <div className="font-medium text-secondary-900">Update Profile</div>
                <div className="text-sm text-secondary-600">Edit your services, rates, and availability</div>
              </div>
            </div>
          </Link>

          <button className="p-4 border rounded-lg hover:bg-secondary-50 transition-colors text-left">
            <div className="flex items-center">
              <Eye className="h-6 w-6 text-primary-600 mr-3" />
              <div>
                <div className="font-medium text-secondary-900">View Public Profile</div>
                <div className="text-sm text-secondary-600">See how clients view your profile</div>
              </div>
            </div>
          </button>

          <button className="p-4 border rounded-lg hover:bg-secondary-50 transition-colors text-left">
            <div className="flex items-center">
              <Award className="h-6 w-6 text-primary-600 mr-3" />
              <div>
                <div className="font-medium text-secondary-900">Add Certifications</div>
                <div className="text-sm text-secondary-600">Showcase your professional credentials</div>
              </div>
            </div>
          </button>

          <button className="p-4 border rounded-lg hover:bg-secondary-50 transition-colors text-left">
            <div className="flex items-center">
              <Settings className="h-6 w-6 text-primary-600 mr-3" />
              <div>
                <div className="font-medium text-secondary-900">Account Settings</div>
                <div className="text-sm text-secondary-600">Manage notifications and preferences</div>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Performance Insights */}
      <div className="bg-white rounded-lg shadow-custom p-6">
        <h3 className="text-lg font-semibold text-secondary-900 mb-4">Performance Insights</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
            <div className="flex items-center">
              <CheckCircle className="h-6 w-6 text-green-600 mr-3" />
              <div>
                <div className="font-medium text-green-900">Great Response Rate!</div>
                <div className="text-sm text-green-700">You respond to 95% of job requests</div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center">
              <Star className="h-6 w-6 text-blue-600 mr-3" />
              <div>
                <div className="font-medium text-blue-900">Excellent Ratings</div>
                <div className="text-sm text-blue-700">Your average rating is 4.8/5.0</div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg">
            <div className="flex items-center">
              <TrendingUp className="h-6 w-6 text-yellow-600 mr-3" />
              <div>
                <div className="font-medium text-yellow-900">Growing Business</div>
                <div className="text-sm text-yellow-700">78% of your clients are repeat customers</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderTabNavigation = () => (
    <div className="border-b border-secondary-200 mb-8">
      <nav className="-mb-px flex space-x-8">
        {[
          { id: 'overview', label: 'Overview', icon: BarChart3 },
          { id: 'requests', label: 'Job Requests', icon: Briefcase },
          { id: 'jobs', label: 'My Jobs', icon: Calendar },
          { id: 'earnings', label: 'Earnings', icon: DollarSign },
          { id: 'profile', label: 'Profile', icon: User }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-secondary-500 hover:text-secondary-700 hover:border-secondary-300'
              }`}
            >
              <Icon className="h-4 w-4 mr-2" />
              {tab.label}
              {tab.id === 'requests' && jobRequests.length > 0 && (
                <span className="ml-2 px-2 py-0.5 bg-red-100 text-red-600 text-xs rounded-full">
                  {jobRequests.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverviewTab();
      case 'requests':
        return renderJobRequestsTab();
      case 'jobs':
        return renderJobsTab();
      case 'earnings':
        return renderEarningsTab();
      case 'profile':
        return renderProfileTab();
      default:
        return renderOverviewTab();
    }
  };

  return (
    <div className="min-h-screen bg-secondary-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-secondary-900">Contractor Dashboard</h1>
          <p className="text-secondary-600">Manage your business and track your performance</p>
        </div>

        {/* Tab Navigation */}
        {renderTabNavigation()}

        {/* Tab Content */}
        {renderActiveTab()}

        {selectedRequest && (
          <div className="mt-8 bg-white rounded-lg shadow-custom p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xl font-semibold text-secondary-900">Request Details</h3>
                <p className="text-sm text-secondary-600">
                  {selectedRequest.client?.name} • {selectedRequest.client?.location}
                </p>
              </div>
              <button
                className="text-secondary-500 hover:text-secondary-700"
                onClick={() => setSelectedRequest(null)}
              >
                Close
              </button>
            </div>
            <p className="text-secondary-700 mb-4">{selectedRequest.description}</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-secondary-600">
              <div>
                <span className="font-medium">Budget</span>
                <p>{selectedRequest.budget}</p>
              </div>
              <div>
                <span className="font-medium">Preferred Date</span>
                <p>
                  {selectedRequest.preferredDate
                    ? new Date(selectedRequest.preferredDate).toLocaleDateString()
                    : 'Flexible'}
                </p>
              </div>
              <div>
                <span className="font-medium">Urgency</span>
                <p className="capitalize">{selectedRequest.urgency || 'N/A'}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ContractorDashboard;
