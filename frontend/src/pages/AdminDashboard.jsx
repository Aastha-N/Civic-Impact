import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  adminAPI,
  complaintAPI,
  pickupAPI,
  listingAPI,
  recyclingAPI,
  educationAPI
} from '../services/api';
import {
  ShieldCheck,
  Users,
  ShieldAlert,
  Trash2,
  Gift,
  MapPin,
  BookOpen,
  Trophy,
  Search,
  Plus,
  Edit,
  Trash,
  Wrench,
  BarChart3,
  Activity,
  Phone,
  Mail,
  Calendar
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { StatusBadge, PriorityBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

export const AdminDashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(urlTab || 'overview');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Tab Data States
  const [users, setUsers] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [pickups, setPickups] = useState([]);
  const [listings, setListings] = useState([]);
  const [centres, setCentres] = useState([]);
  const [topics, setTopics] = useState([]);
  const [serviceMembers, setServiceMembers] = useState([]);

  // Create Service Team Account
const [staffForm, setStaffForm] = useState({
  name: '',
  email: '',
  phone: '',
  password: '',
  address: ''
});
const [staffSubmitting, setStaffSubmitting] = useState(false);
const [staffMessage, setStaffMessage] = useState('');

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('All');
  const [complaintSearch, setComplaintSearch] = useState('');
  const [complaintStatusFilter, setComplaintStatusFilter] = useState('All');
  const [complaintPriorityFilter, setComplaintPriorityFilter] = useState('All');
  const [pickupSearch, setPickupSearch] = useState('');
  const [pickupStatusFilter, setPickupStatusFilter] = useState('All');

  // Assignment Modal
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [assignNote, setAssignNote] = useState('');

  // Priority Override Modal
  const [priorityModalOpen, setPriorityModalOpen] = useState(false);
  const [overridePriorityVal, setOverridePriorityVal] = useState('Medium');
  const [overrideReason, setOverrideReason] = useState('');

  // Schedule Pickup Modal
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [selectedPickup, setSelectedPickup] = useState(null);
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [pickupServiceId, setPickupServiceId] = useState('');

  // Add/Edit Recycling Centre Modal
  const [centreModalOpen, setCentreModalOpen] = useState(false);
  const [centreForm, setCentreForm] = useState({
    name: '',
    address: '',
    accepted_materials: '',
    contact_phone: '',
    contact_email: '',
    official_website: '',
    opening_hours: '',
    description: '',
    source_reference: '',
    verification_status: 'Requires Confirmation'
  });
  const [editingCentreId, setEditingCentreId] = useState(null);

  // Add/Edit Education Topic Modal
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [topicForm, setTopicForm] = useState({
    title: '',
    category: 'Dry Waste',
    description: '',
    examples: '',
    disposal_action: '',
    tips: '',
    icon: 'Package',
    image_url: ''
  });
  const [editingTopicId, setEditingTopicId] = useState(null);
  const handleCreateStaff = async (e) => {
  e.preventDefault();
  setStaffSubmitting(true);
  setStaffMessage('');

  try {
    await adminAPI.createServiceTeam(staffForm);

    setStaffMessage('Service Team account created successfully!');
    setStaffForm({
      name: '',
      email: '',
      phone: '',
      password: '',
      address: ''
    });

    const response = await adminAPI.getServiceTeam();
    setServiceMembers(response.data.members || []);
  } catch (error) {
    setStaffMessage(
      error.response?.data?.message || 'Failed to create account.'
    );
  } finally {
    setStaffSubmitting(false);
  }
};

  const validTabs = ['overview', 'users', 'team', 'complaints', 'pickups', 'listings', 'centres', 'education', 'analytics'];

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    const nextTab = urlTab && validTabs.includes(urlTab) ? urlTab : 'overview';
    loadTabData(nextTab, false);
  }, [urlTab]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [statsRes, teamRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getServiceTeam()
      ]);
      if (statsRes.data.success) setStats(statsRes.data.stats);
      if (teamRes.data.success) setServiceMembers(teamRes.data.members);
    } catch (err) {
      console.error('Error loading admin overview:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadTabData = async (tab, updateUrl = true) => {
    setActiveTab(tab);
    if (updateUrl) {
      setSearchParams(tab === 'overview' ? {} : { tab });
    }
    try {
      if (tab === 'overview' || tab === 'analytics') {
        const [statsRes, teamRes] = await Promise.all([
          adminAPI.getStats(),
          adminAPI.getServiceTeam()
        ]);
        if (statsRes.data.success) setStats(statsRes.data.stats);
        if (teamRes.data.success) setServiceMembers(teamRes.data.members);
      } else if (tab === 'users') {
        const res = await adminAPI.getUsers({ role: userRoleFilter, search: userSearch });
        if (res.data.success) setUsers(res.data.users);
      } else if (tab === 'team') {
        const res = await adminAPI.getServiceTeam();
        if (res.data.success) setServiceMembers(res.data.members);
      } else if (tab === 'complaints') {
        const res = await complaintAPI.getComplaints({
          myOnly: 'false',
          search: complaintSearch,
          status: complaintStatusFilter,
          priority: complaintPriorityFilter
        });
        if (res.data.success) setComplaints(res.data.complaints);
      } else if (tab === 'pickups') {
        const res = await pickupAPI.getPickups({
          myOnly: 'false',
          search: pickupSearch,
          status: pickupStatusFilter
        });
        if (res.data.success) setPickups(res.data.pickups);
      } else if (tab === 'listings') {
        const res = await listingAPI.getListings();
        if (res.data.success) setListings(res.data.listings);
      } else if (tab === 'centres') {
        const res = await recyclingAPI.getCentres();
        if (res.data.success) setCentres(res.data.centres);
      } else if (tab === 'education') {
        const res = await educationAPI.getContent();
        if (res.data.success) setTopics(res.data.topics);
      }
    } catch (err) {
      console.error(`Error loading data for ${tab}:`, err);
    }
  };

  // Reload filtered directory/tables when dropdown filters change
  useEffect(() => {
    if (activeTab === 'users') loadTabData('users', false);
  }, [userRoleFilter]);

  useEffect(() => {
    if (activeTab === 'complaints') loadTabData('complaints', false);
  }, [complaintStatusFilter, complaintPriorityFilter]);

  useEffect(() => {
    if (activeTab === 'pickups') loadTabData('pickups', false);
  }, [pickupStatusFilter]);

  // User Role Update
  const handleRoleChange = async (userId, newRole) => {
    try {
      await adminAPI.updateUserRole(userId, { role: newRole });
      await Promise.all([loadTabData('users', false), fetchInitialData()]);
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating role');
    }
  };

  // Complaint Assignment Submit
  const handleAssignComplaint = async (e) => {
    e.preventDefault();
    if (!selectedComplaint || !selectedServiceId) return;
    try {
      await complaintAPI.assignComplaint(selectedComplaint.id, {
        serviceTeamUserId: selectedServiceId,
        note: assignNote
      });
      setAssignModalOpen(false);
      await Promise.all([loadTabData('complaints', false), fetchInitialData()]);
    } catch (err) {
      alert(err.response?.data?.message || 'Error assigning complaint');
    }
  };

  // Priority Override Submit
  const handleOverridePriority = async (e) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    try {
      await complaintAPI.overridePriority(selectedComplaint.id, {
        priority: overridePriorityVal,
        priorityReason: overrideReason
      });
      setPriorityModalOpen(false);
      await Promise.all([loadTabData('complaints', false), fetchInitialData()]);
    } catch (err) {
      alert(err.response?.data?.message || 'Error overriding priority');
    }
  };

  // Schedule Pickup Submit
  const handleSchedulePickup = async (e) => {
    e.preventDefault();
    if (!selectedPickup) return;
    try {
      await pickupAPI.scheduleAndAssign(selectedPickup.id, {
        scheduled_date: scheduledDate,
        scheduled_time: scheduledTime,
        assigned_to_user_id: pickupServiceId || null
      });
      setScheduleModalOpen(false);
      await Promise.all([loadTabData('pickups', false), fetchInitialData()]);
    } catch (err) {
      alert(err.response?.data?.message || 'Error scheduling pickup');
    }
  };

  // Recycling Centre Save
  const handleSaveCentre = async (e) => {
    e.preventDefault();
    try {
      if (editingCentreId) {
        await recyclingAPI.updateCentre(editingCentreId, centreForm);
      } else {
        await recyclingAPI.createCentre(centreForm);
      }
      setCentreModalOpen(false);
      setEditingCentreId(null);
      await Promise.all([loadTabData('centres', false), fetchInitialData()]);
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving recycling centre');
    }
  };

  const handleDeleteCentre = async (id) => {
    if (!window.confirm('Are you sure you want to delete this recycling centre?')) return;
    try {
      await recyclingAPI.deleteCentre(id);
      await Promise.all([loadTabData('centres', false), fetchInitialData()]);
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting centre');
    }
  };

  // Education Topic Save
  const handleSaveTopic = async (e) => {
    e.preventDefault();
    try {
      if (editingTopicId) {
        await educationAPI.updateTopic(editingTopicId, topicForm);
      } else {
        await educationAPI.createTopic(topicForm);
      }
      setTopicModalOpen(false);
      setEditingTopicId(null);
      loadTabData('education', false);
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving topic');
    }
  };

  const handleDeleteTopic = async (id) => {
    if (!window.confirm('Delete this educational topic?')) return;
    try {
      await educationAPI.deleteTopic(id);
      loadTabData('education', false);
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting topic');
    }
  };

  // Moderation: Remove listing
  const handleDeleteListing = async (id) => {
    if (!window.confirm('Moderate & remove this item listing?')) return;
    try {
      await listingAPI.deleteListing(id);
      loadTabData('listings', false);
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting listing');
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading Admin Control Center..." />;
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: ShieldCheck },
    { id: 'users', label: 'Citizen Directory', icon: Users },
    { id: 'team', label: 'Service Team', icon: Wrench },
    { id: 'complaints', label: 'Complaints', icon: ShieldAlert },
    { id: 'pickups', label: 'Waste Pickups', icon: Trash2 },
    { id: 'centres', label: 'Recycling Centres', icon: MapPin },
    { id: 'education', label: 'Waste Education', icon: BookOpen },
    { id: 'listings', label: 'Reuse Moderation', icon: Gift },
    { id: 'analytics', label: 'Platform Analytics', icon: BarChart3 },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border border-slate-800 shadow-xl">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-bold mb-2">
            <ShieldCheck size={14} />
            <span>Municipal Administrator Control Centre</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">Civic Impact Administration</h1>
          <p className="text-xs text-slate-400 mt-1">
            Live database governance, citizen directory, complaint assignments, and municipal analytics.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 bg-emerald-500/20 text-emerald-400 rounded-xl text-xs font-bold border border-emerald-500/30">
            System Status: Operational
          </span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex overflow-x-auto pb-2 gap-2 border-b border-slate-200">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => loadTabData(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                activeTab === tab.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <StatCard
              title="Registered Citizens"
              value={stats.users.citizens}
              icon={Users}
              color="blue"
              subtitle={`${stats.users.serviceTeam} Service Team • ${stats.users.total} Total Users`}
            />
            <StatCard
              title="Total Complaints"
              value={stats.complaints.total}
              icon={ShieldAlert}
              color="amber"
              subtitle={`${stats.complaints.pending} Pending • ${stats.complaints.resolved} Resolved`}
            />
            <StatCard
              title="Waste Pickups"
              value={stats.pickups.total}
              icon={Trash2}
              color="teal"
              subtitle={`${stats.pickups.completed} Completed • ${stats.pickups.pending} Active`}
            />
            <StatCard
              title="Green Points Distributed"
              value={stats.greenPointsAwarded}
              icon={Trophy}
              color="emerald"
              subtitle={`${stats.recyclingCentresCount} Verified Recycling Facilities`}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent Live Platform Activity */}
            <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Activity size={18} className="text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-900">Recent Platform Activities (Live DB)</h3>
                </div>
                <span className="text-[11px] text-slate-400">Real-time activity feed</span>
              </div>

              {!stats.recentActivities || stats.recentActivities.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">
                  No recent citizen or field activities logged in the database yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {stats.recentActivities.map((act, idx) => (
                    <div key={`${act.activity_kind}-${act.ref_id}-${idx}`} className="py-3 flex items-center justify-between gap-4 text-xs">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            act.activity_kind === 'complaint'
                              ? 'bg-amber-50 text-amber-700'
                              : act.activity_kind === 'pickup'
                              ? 'bg-teal-50 text-teal-700'
                              : 'bg-blue-50 text-blue-700'
                          }`}>
                            {act.activity_kind}
                          </span>
                          <span className="font-bold text-slate-800 truncate">{act.summary}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          By {act.actor_name || 'System User'} • Ref #{act.ref_id}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <StatusBadge status={act.status} />
                        <span className="block text-[10px] text-slate-400 mt-1">
                          {new Date(act.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Category Breakdown */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-800">Complaints by Category</h3>
              {stats.complaints.byCategory.length === 0 ? (
                <p className="text-xs text-slate-400 py-4">No complaints logged yet.</p>
              ) : (
                <div className="space-y-2">
                  {stats.complaints.byCategory.map((cat) => (
                    <div key={cat.category} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-50">
                      <span className="font-semibold text-slate-700">{cat.category}</span>
                      <span className="px-2 py-0.5 bg-slate-100 font-bold rounded-md text-slate-800">{cat.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Platform Analytics */}
      {activeTab === 'analytics' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <StatCard title="Total Platform Users" value={stats.users.total} icon={Users} color="blue" subtitle={`${stats.users.citizens} Citizens • ${stats.users.serviceTeam} Field Staff`} />
            <StatCard title="Resolution Rate" value={stats.complaints.total ? `${Math.round((stats.complaints.resolved / stats.complaints.total) * 100)}%` : '0%'} icon={ShieldCheck} color="emerald" subtitle={`${stats.complaints.resolved} of ${stats.complaints.total} complaints resolved`} />
            <StatCard title="Pickup Completion" value={stats.pickups.total ? `${Math.round((stats.pickups.completed / stats.pickups.total) * 100)}%` : '0%'} icon={Trash2} color="teal" subtitle={`${stats.pickups.completed} of ${stats.pickups.total} waste pickups completed`} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-800">Complaints Breakdown by Category</h3>
              {stats.complaints.byCategory.length === 0 ? (
                <p className="text-xs text-slate-400">No complaint data recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {stats.complaints.byCategory.map((cat) => (
                    <div key={cat.category} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-50">
                      <span className="font-semibold text-slate-700">{cat.category}</span>
                      <span className="px-2.5 py-0.5 bg-slate-100 font-bold rounded-md text-slate-800">{cat.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-800">Complaints Breakdown by Priority</h3>
              {stats.complaints.byPriority.length === 0 ? (
                <p className="text-xs text-slate-400">No priority data recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {stats.complaints.byPriority.map((p) => (
                    <div key={p.priority} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-50">
                      <PriorityBadge priority={p.priority} />
                      <span className="px-2.5 py-0.5 bg-slate-100 font-bold rounded-md text-slate-800">{p.count} issues</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Complaints Management */}
      {activeTab === 'complaints' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Complaints Dispatch & Triage</h3>
              <span className="text-xs text-slate-500">{complaints.length} Complaints Found</span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadTabData('complaints', false);
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                <input
                  type="text"
                  value={complaintSearch}
                  onChange={(e) => setComplaintSearch(e.target.value)}
                  placeholder="Search ID, citizen, title, or address..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <select
                value={complaintStatusFilter}
                onChange={(e) => setComplaintStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
              >
                <option value="All">Status: All</option>
                <option value="Submitted">Submitted</option>
                <option value="Under Review">Under Review</option>
                <option value="Assigned">Assigned</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
                <option value="Closed">Closed</option>
              </select>
              <select
                value={complaintPriorityFilter}
                onChange={(e) => setComplaintPriorityFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
              >
                <option value="All">Priority: All</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
              <button type="submit" className="px-4 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-bold">
                Filter
              </button>
            </form>
          </div>

          <div className="overflow-x-auto">
            {complaints.length === 0 ? (
              <p className="text-xs text-slate-400 py-10 text-center">No matching citizen complaints found in the database.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="p-3.5">Complaint & Date</th>
                    <th className="p-3.5">Citizen</th>
                    <th className="p-3.5">Issue, Category & Location</th>
                    <th className="p-3.5">Priority</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Assigned To</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {complaints.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/60 transition">
                      <td className="p-3.5 whitespace-nowrap">
                        <p className="font-bold text-slate-800">{c.complaint_id}</p>
                        <p className="text-[11px] text-slate-400">{new Date(c.created_at).toLocaleDateString()}</p>
                      </td>
                      <td className="p-3.5">
                        <p className="font-semibold text-slate-800">{c.citizen_name || 'Resident'}</p>
                        <p className="text-[11px] text-slate-500">{c.citizen_email || c.citizen_phone}</p>
                      </td>
                      <td className="p-3.5 max-w-xs">
                        <span className="text-[10px] font-bold uppercase text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">{c.category}</span>
                        <p className="font-bold text-slate-900 truncate mt-0.5">{c.title}</p>
                        <p className="text-[11px] text-slate-500 line-clamp-1">{c.description}</p>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">📍 {c.address}</p>
                      </td>
                      <td className="p-3.5">
                        <PriorityBadge priority={c.priority} reason={c.priority_reason} />
                      </td>
                      <td className="p-3.5">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="p-3.5 font-semibold text-slate-700">
                        {c.assigned_to_name || <span className="text-slate-400 italic">Unassigned</span>}
                      </td>
                      <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => {
                            setSelectedComplaint(c);
                            setSelectedServiceId(c.assigned_to_user_id || '');
                            setAssignNote('');
                            setAssignModalOpen(true);
                          }}
                          className="px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg font-bold"
                        >
                          Assign Team
                        </button>
                        <button
                          onClick={() => {
                            setSelectedComplaint(c);
                            setOverridePriorityVal(c.priority);
                            setOverrideReason('');
                            setPriorityModalOpen(true);
                          }}
                          className="px-2.5 py-1 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg font-bold"
                        >
                          Priority
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Tab: Pickups Management */}
      {activeTab === 'pickups' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Doorstep Waste Pickups Management</h3>
              <span className="text-xs text-slate-500">{pickups.length} Requests Found</span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadTabData('pickups', false);
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                <input
                  type="text"
                  value={pickupSearch}
                  onChange={(e) => setPickupSearch(e.target.value)}
                  placeholder="Search pickup ID, citizen name, or address..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <select
                value={pickupStatusFilter}
                onChange={(e) => setPickupStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
              >
                <option value="All">Status: All</option>
                <option value="Requested">Requested</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Assigned">Assigned</option>
                <option value="Picked Up">Picked Up</option>
                <option value="Completed">Completed</option>
              </select>
              <button type="submit" className="px-4 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-bold">
                Filter
              </button>
            </form>
          </div>

          <div className="overflow-x-auto">
            {pickups.length === 0 ? (
              <p className="text-xs text-slate-400 py-10 text-center">No matching waste pickup requests found.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="p-3.5">Pickup ID</th>
                    <th className="p-3.5">Waste Type & Qty</th>
                    <th className="p-3.5">Citizen & Address</th>
                    <th className="p-3.5">Preferred Date/Time</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Assigned To</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pickups.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/60 transition">
                      <td className="p-3.5 font-bold text-slate-800">{p.pickup_id}</td>
                      <td className="p-3.5">
                        <p className="font-bold text-slate-900">{p.waste_type}</p>
                        <p className="text-[11px] text-slate-500">{p.quantity}</p>
                      </td>
                      <td className="p-3.5 max-w-xs">
                        <p className="font-semibold text-slate-800">{p.citizen_name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{p.pickup_address}</p>
                      </td>
                      <td className="p-3.5 text-slate-700">
                        {p.scheduled_date || p.preferred_date} • {p.scheduled_time || p.preferred_time}
                      </td>
                      <td className="p-3.5">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="p-3.5 font-semibold text-slate-700">
                        {p.assigned_to_name || <span className="text-slate-400 italic">Unassigned</span>}
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => {
                            setSelectedPickup(p);
                            setScheduledDate(p.scheduled_date || p.preferred_date);
                            setScheduledTime(p.scheduled_time || p.preferred_time);
                            setPickupServiceId(p.assigned_to_user_id || '');
                            setScheduleModalOpen(true);
                          }}
                          className="px-3 py-1 bg-teal-50 text-teal-700 hover:bg-teal-100 rounded-lg font-bold"
                        >
                          Schedule / Assign
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Tab: User Directory (Real Registered Users) */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Registered User Directory</h3>
              <span className="text-xs text-slate-500">{users.length} Users Found</span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadTabData('users', false);
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search by name, email, phone, or address..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
              >
                <option value="All">All Roles</option>
                <option value="citizen">Citizens Only</option>
                <option value="service_team">Service Team Only</option>
                <option value="admin">Admins Only</option>
              </select>
              <button type="submit" className="px-4 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-bold">
                Search
              </button>
            </form>
          </div>

          <div className="overflow-x-auto">
            {users.length === 0 ? (
              <p className="text-xs text-slate-400 py-10 text-center">No registered users matching your filters.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="p-3.5">User</th>
                    <th className="p-3.5">Contact</th>
                    <th className="p-3.5">Registered</th>
                    <th className="p-3.5">Activity / Points</th>
                    <th className="p-3.5">Role</th>
                    <th className="p-3.5 text-right">Manage Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/60 transition">
                      <td className="p-3.5">
                        <p className="font-bold text-slate-900">{u.name}</p>
                        <p className="text-[11px] text-slate-400">User #{u.id} • Active</p>
                      </td>
                      <td className="p-3.5">
                        <p className="text-slate-800">{u.email}</p>
                        <p className="text-[11px] text-slate-500">{u.phone}</p>
                      </td>
                      <td className="p-3.5 text-slate-600 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={12} className="text-slate-400" />
                          {new Date(u.created_at).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="p-3.5">
                        {u.role === 'citizen' ? (
                          <div>
                            <span className="font-bold text-emerald-700">🌱 {u.green_points} pts</span>
                            <span className="block text-[11px] text-slate-500">
                              {u.complaints_count} issues • {u.pickups_count || 0} pickups
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-500 italic">Staff account</span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          u.role === 'admin' ? 'bg-purple-100 text-purple-800' : u.role === 'service_team' ? 'bg-teal-100 text-teal-800' : 'bg-slate-100 text-slate-800'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="px-2 py-1 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                        >
                          <option value="citizen">Citizen</option>
                          <option value="service_team">Service Team</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Tab: Service Team Management */}
      {activeTab === 'team' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Service Team Personnel & Field Workload</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Assign new service staff by updating any registered user's role in the Citizen Directory.
              </p>
            </div>
            <span className="px-3 py-1 bg-teal-50 text-teal-700 rounded-xl text-xs font-bold">
              {serviceMembers.length} Field Staff
            </span>
          </div>
                    {/* Create Service Team Account */}
          <form onSubmit={handleCreateStaff} className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-4">
            <h4 className="font-bold text-sm text-slate-900">Create New Service Team Account</h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                ['name', 'Full Name', 'text'],
                ['email', 'Email Address', 'email'],
                ['phone', 'Phone Number', 'tel'],
                ['password', 'Temporary Password', 'password'],
                ['address', 'Address', 'text']
              ].map(([field, label, type]) => (
                <div key={field}>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {label}
                  </label>
                  <input
                    type={type}
                    required
                    minLength={field === 'password' ? 8 : undefined}
                    value={staffForm[field]}
                    onChange={(e) =>
                      setStaffForm({ ...staffForm, [field]: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              ))}
            </div>

            {staffMessage && (
              <p className="text-sm font-medium text-slate-700">{staffMessage}</p>
            )}

            <button
              type="submit"
              disabled={staffSubmitting}
              className="px-5 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-bold disabled:opacity-50"
            >
              {staffSubmitting ? 'Creating Account...' : 'Create Staff Account'}
            </button>
          </form>

          {serviceMembers.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No Service Team members registered yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {serviceMembers.map((m) => (
                <div key={m.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{m.name}</h4>
                      <span className="text-[11px] font-semibold text-teal-700">Field Staff ID #{m.id}</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-bold uppercase">
                      Service Team
                    </span>
                  </div>
                  <div className="space-y-1 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5"><Mail size={13} className="text-slate-400" /><span>{m.email}</span></div>
                    <div className="flex items-center gap-1.5"><Phone size={13} className="text-slate-400" /><span>{m.phone}</span></div>
                    <div className="flex items-center gap-1.5"><MapPin size={13} className="text-slate-400" /><span className="truncate">{m.address}</span></div>
                  </div>
                  <div className="pt-2 border-t border-slate-200 grid grid-cols-3 gap-2 text-center text-[11px]">
                    <div className="bg-white p-2 rounded-xl border border-slate-100">
                      <span className="font-black text-amber-600 block text-sm">{m.active_complaints_count || 0}</span>
                      <span className="text-slate-500">Active Issues</span>
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-slate-100">
                      <span className="font-black text-teal-600 block text-sm">{m.active_pickups_count || 0}</span>
                      <span className="text-slate-500">Active Pickups</span>
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-slate-100">
                      <span className="font-black text-emerald-600 block text-sm">{m.completed_tasks_count || 0}</span>
                      <span className="text-slate-500">Completed</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab: Reuse Listings Moderation */}
      {activeTab === 'listings' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Reuse Marketplace Listings</h3>
            <span className="text-xs text-slate-500">{listings.length} Listings</span>
          </div>

          <div className="overflow-x-auto">
            {listings.length === 0 ? (
              <p className="text-xs text-slate-400 py-10 text-center">No citizen reuse listings submitted yet.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="p-3.5">Item Title</th>
                    <th className="p-3.5">Type & Category</th>
                    <th className="p-3.5">Condition</th>
                    <th className="p-3.5">Owner</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Moderate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {listings.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/60 transition">
                      <td className="p-3.5 font-bold text-slate-900 max-w-xs truncate">{l.title}</td>
                      <td className="p-3.5">
                        <span className="font-semibold text-slate-800">{l.listing_type}</span>
                        <span className="text-slate-400 text-[11px] block">{l.category}</span>
                      </td>
                      <td className="p-3.5 text-slate-600">{l.condition}</td>
                      <td className="p-3.5 text-slate-700">{l.owner_name}</td>
                      <td className="p-3.5"><StatusBadge status={l.availability_status} /></td>
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => handleDeleteListing(l.id)}
                          className="px-2.5 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-lg font-bold"
                        >
                          Remove Listing
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Tab: Recycling Centres */}
      {activeTab === 'centres' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Manage Verified Recycling Centres Directory</h3>
            <button
              onClick={() => {
                setEditingCentreId(null);
                setCentreForm({
                  name: '',
                  address: '',
                  accepted_materials: '',
                  contact_phone: '',
                  contact_email: '',
                  opening_hours: '',
                  description: '',
                  source_reference: '',
                  verification_status: 'Requires Confirmation'
                });
                setCentreModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition"
            >
              <Plus size={14} />
              <span>Add Recycling Centre</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {centres.map((c) => (
              <div key={c.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">{c.name}</h4>
                    {c.verification_status && (
                      <span className="inline-block text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded mt-1">
                        {c.verification_status}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingCentreId(c.id);
                        setCentreForm({
                          name: c.name,
                          address: c.address,
                          accepted_materials: c.accepted_materials,
                          contact_phone: c.contact_phone || '',
                          contact_email: c.contact_email || '',
			  official_website: c.official_website || '',
                          opening_hours: c.opening_hours || '',
                          description: c.description || '',
                          source_reference: c.source_reference || '',
                          verification_status: c.verification_status || 'Requires Confirmation'
                        });
                        setCentreModalOpen(true);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-700"
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      onClick={() => handleDeleteCentre(c.id)}
                      className="p-1 text-rose-400 hover:text-rose-700"
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">{c.address}</p>
                <div className="pt-1 text-[11px] text-emerald-700 font-semibold">
                  Materials: {c.accepted_materials}
                </div>
                {c.source_reference && (
                  <p className="text-[10px] text-slate-400">Source: {c.source_reference}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Education Management */}
      {activeTab === 'education' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Manage Waste Segregation Topics</h3>
            <button
              onClick={() => {
                setEditingTopicId(null);
                setTopicForm({
                  title: '',
                  category: 'Dry Waste',
                  description: '',
                  examples: '',
                  disposal_action: '',
                  tips: '',
                  icon: 'Package',
                  image_url: ''
                });
                setTopicModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition"
            >
              <Plus size={14} />
              <span>Add Topic</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {topics.map((t) => (
              <div key={t.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      {t.category}
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mt-1">{t.title}</h4>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingTopicId(t.id);
                        setTopicForm({
                          title: t.title,
                          category: t.category,
                          description: t.description,
                          examples: t.examples,
                          disposal_action: t.disposal_action,
                          tips: t.tips || '',
                          icon: t.icon || 'Package',
                          image_url: t.image_url || ''
                        });
                        setTopicModalOpen(true);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-700"
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      onClick={() => handleDeleteTopic(t.id)}
                      className="p-1 text-rose-400 hover:text-rose-700"
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-600">{t.description}</p>
                <p className="text-[11px] text-slate-500"><strong>Examples:</strong> {t.examples}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: Assign Complaint */}
      <Modal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title={`Assign Service Personnel: ${selectedComplaint?.complaint_id}`}
      >
        <form onSubmit={handleAssignComplaint} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Select Service Team Member *</label>
            <select
              required
              value={selectedServiceId}
              onChange={(e) => setSelectedServiceId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">-- Choose Personnel --</option>
              {serviceMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.phone})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Assignment Directive / Notes</label>
            <textarea
              rows={2}
              value={assignNote}
              onChange={(e) => setAssignNote(e.target.value)}
              placeholder="e.g. Prioritize morning clearing before school gates open..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setAssignModalOpen(false)}
              className="px-4 py-2 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold"
            >
              Confirm Assignment
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Override Priority */}
      <Modal
        isOpen={priorityModalOpen}
        onClose={() => setPriorityModalOpen(false)}
        title={`Override Priority: ${selectedComplaint?.complaint_id}`}
      >
        <form onSubmit={handleOverridePriority} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">New Priority *</label>
            <select
              value={overridePriorityVal}
              onChange={(e) => setOverridePriorityVal(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Reason for Override *</label>
            <textarea
              required
              rows={2}
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder="e.g. Urgent public safety override."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setPriorityModalOpen(false)}
              className="px-4 py-2 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
            >
              Apply Override
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Schedule Pickup */}
      <Modal
        isOpen={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title={`Schedule Waste Pickup: ${selectedPickup?.pickup_id}`}
      >
        <form onSubmit={handleSchedulePickup} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Confirmed Date *</label>
              <input
                type="date"
                required
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Time Slot *</label>
              <input
                type="text"
                required
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                placeholder="e.g. 10:00 AM - 12:00 PM"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Assign Service Team Personnel</label>
            <select
              value={pickupServiceId}
              onChange={(e) => setPickupServiceId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            >
              <option value="">-- Optional / Keep Unassigned --</option>
              {serviceMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.phone})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setScheduleModalOpen(false)}
              className="px-4 py-2 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold"
            >
              Save Schedule
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Recycling Centre Add/Edit */}
      <Modal
        isOpen={centreModalOpen}
        onClose={() => setCentreModalOpen(false)}
        title={editingCentreId ? 'Edit Recycling Centre' : 'Add New Recycling Centre'}
      >
        <form onSubmit={handleSaveCentre} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Centre Name *</label>
            <input
              type="text"
              required
              value={centreForm.name}
              onChange={(e) => setCentreForm({ ...centreForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Verified Address *</label>
            <input
              type="text"
              required
              value={centreForm.address}
              onChange={(e) => setCentreForm({ ...centreForm, address: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Accepted Materials (comma separated) *</label>
            <input
              type="text"
              required
              placeholder="Plastic, Paper, Glass, Metal, E-waste"
              value={centreForm.accepted_materials}
              onChange={(e) => setCentreForm({ ...centreForm, accepted_materials: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Contact Phone (Leave blank if unverified)</label>
              <input
                type="text"
                value={centreForm.contact_phone}
                onChange={(e) => setCentreForm({ ...centreForm, contact_phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Operating Hours</label>
              <input
                type="text"
                value={centreForm.opening_hours}
                onChange={(e) => setCentreForm({ ...centreForm, opening_hours: e.target.value })}
                placeholder="Confirmation required"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
         <div className="grid grid-cols-2 gap-2">
  <div>
    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Source / Reference</label>
    <input
      type="text"
      value={centreForm.source_reference}
      onChange={(e) => setCentreForm({ ...centreForm, source_reference: e.target.value })}
      placeholder="e.g. UKPCB Portal"
      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
    />
  </div>

  <div>
    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Official Website</label>
    <input
      type="url"
      value={centreForm.official_website}
      onChange={(e) => setCentreForm({ ...centreForm, official_website: e.target.value })}
      placeholder="https://example.com"
      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
    />
  </div>
</div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Verification Status</label>
              <select
                value={centreForm.verification_status}
                onChange={(e) => setCentreForm({ ...centreForm, verification_status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
              >
                <option value="Verified Public Office">Verified Public Office</option>
                <option value="Address Verified (Hours/Contact Confirmation Required)">Address Verified (Confirmation Needed)</option>
                <option value="Requires Confirmation">Requires Confirmation</option>
              </select>
            </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setCentreModalOpen(false)}
              className="px-4 py-2 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold"
            >
              Save Centre
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Education Topic Add/Edit */}
      <Modal
        isOpen={topicModalOpen}
        onClose={() => setTopicModalOpen(false)}
        title={editingTopicId ? 'Edit Educational Topic' : 'Add Educational Topic'}
      >
        <form onSubmit={handleSaveTopic} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Topic Title *</label>
            <input
              type="text"
              required
              value={topicForm.title}
              onChange={(e) => setTopicForm({ ...topicForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Category *</label>
            <select
              value={topicForm.category}
              onChange={(e) => setTopicForm({ ...topicForm, category: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
            >
              <option value="Wet Waste">Wet Waste</option>
              <option value="Dry Waste">Dry Waste</option>
              <option value="Plastic Waste">Plastic Waste</option>
              <option value="Paper & Cardboard">Paper & Cardboard</option>
              <option value="Glass & Metal">Glass & Metal</option>
              <option value="E-Waste">E-Waste</option>
              <option value="Hazardous Waste">Hazardous Waste</option>
              <option value="Composting">Composting</option>
              <option value="Recycling">Recycling</option>
              <option value="Waste Reduction & Reuse">Waste Reduction & Reuse</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Description *</label>
            <textarea
              required
              rows={2}
              value={topicForm.description}
              onChange={(e) => setTopicForm({ ...topicForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Common Examples *</label>
            <input
              type="text"
              required
              placeholder="e.g. Cardboard boxes, newspapers, bottles"
              value={topicForm.examples}
              onChange={(e) => setTopicForm({ ...topicForm, examples: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Disposal Action *</label>
            <textarea
              required
              rows={2}
              value={topicForm.disposal_action}
              onChange={(e) => setTopicForm({ ...topicForm, disposal_action: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Practical Environmental Tip</label>
            <input
              type="text"
              value={topicForm.tips}
              onChange={(e) => setTopicForm({ ...topicForm, tips: e.target.value })}
              placeholder="Practical eco tip for households"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setTopicModalOpen(false)}
              className="px-4 py-2 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold"
            >
              Save Topic
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
