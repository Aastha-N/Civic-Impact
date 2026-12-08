import React, { useState, useEffect } from 'react';
import { recyclingAPI } from '../services/api';
import {
  MapPin,
  Search,
  Phone,
  Mail,
  Clock,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  BookOpen
} from 'lucide-react';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { EmptyState } from '../components/common/StatCard';

export const RecyclingCentresPage = () => {
  const [centres, setCentres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [material, setMaterial] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchCentres();
  }, [material]);

  const fetchCentres = async () => {
    try {
      setLoading(true);
      const res = await recyclingAPI.getCentres({
        material: material === 'All' ? '' : material,
        search
      });
      if (res.data.success) {
        setCentres(res.data.centres);
      }
    } catch (err) {
      console.error('Error fetching recycling centres:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCentres();
  };

  const materialsList = ['All', 'Wet Waste', 'Dry Waste', 'E-waste', 'Lithium-ion Batteries', 'Composting'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="text-blue-600" size={26} />
            <h1 className="text-2xl font-black text-slate-900">Recycling Centres Directory</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Publicly verified waste processing, municipal SWM, and authorized E-Waste facilities in Dehradun & Uttarakhand.
          </p>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold">
          <ShieldCheck size={14} className="text-emerald-600" />
          <span>Public Registry & Source Attributed</span>
        </div>
      </div>

      {/* Verification Disclaimer */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900">
        <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Accuracy Notice:</strong> Only publicly documented facilities are listed below with source attribution. Where direct phone numbers or public drop-off hours are not officially published, they are marked as <em>Confirmation required</em> rather than guessed.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by facility name, Dehradun / Uttarakhand location, or material..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {materialsList.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMaterial(m)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  material === m
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition"
          >
            Search
          </button>
        </form>
      </div>

      {/* Centres Grid */}
      {loading ? (
        <LoadingSpinner label="Loading Verified Recycling Facilities..." />
      ) : centres.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No Verified Recycling Centres Found"
          description="No publicly verified facilities matched your selected waste stream or search query. Try clearing your filter or ask our Smart Assistant for safe disposal steps."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {centres.map((c) => {
            const isFullyVerified = c.verification_status === 'Verified Public Office';
            return (
              <div
                key={c.id}
                className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{c.name}</h3>
                      <p className="text-xs text-slate-500 flex items-start gap-1 mt-1">
                        <MapPin size={12} className="shrink-0 text-slate-400 mt-0.5" />
                        <span>{c.address}</span>
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full whitespace-nowrap ${
                        isFullyVerified
                          ? 'text-emerald-700 bg-emerald-50 border border-emerald-200'
                          : 'text-amber-700 bg-amber-50 border border-amber-200'
                      }`}
                    >
                      {c.verification_status || 'Requires Confirmation'}
                    </span>
                  </div>

                  {c.description && (
                    <p className="text-xs text-slate-600 leading-relaxed">{c.description}</p>
                  )}

                  {/* Accepted Materials Badges */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Accepted Materials / Scope:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {c.accepted_materials.split(',').map((mat, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-100"
                        >
                          ✓ {mat.trim()}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Contact and Timings (honest confirmation notice when unverified) */}
                  <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Clock size={13} className="text-slate-400 shrink-0" />
                      <span>
                        {c.opening_hours || <em className="text-slate-400">Hours: Confirmation required</em>}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Phone size={13} className="text-slate-400 shrink-0" />
                      <span>
                        {c.contact_phone || <em className="text-slate-400">Phone: Confirmation required</em>}
                      </span>
                    </div>
                    {c.contact_email && (
                      <div className="flex items-center gap-1.5 sm:col-span-2">
                        <Mail size={13} className="text-slate-400 shrink-0" />
                        <span className="truncate">{c.contact_email}</span>
                      </div>
                    )}
                  </div>

                  {c.source_reference && (
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-1.5 text-[11px] text-slate-500">
                      <BookOpen size={12} className="shrink-0 mt-0.5 text-slate-400" />
                      <span><strong>Source:</strong> {c.source_reference}</span>
                    </div>
                  )}
                </div>

                {/* Action: Open in Google Maps */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    {c.location_lat && c.location_lng ? `Approx Geo: ${c.location_lat}, ${c.location_lng}` : 'Dehradun / Uttarakhand Region'}
                  </span>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      c.name + ' ' + c.address
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
                  >
                    <span>Directions on Maps</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
