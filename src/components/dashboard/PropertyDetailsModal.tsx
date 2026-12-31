import React, { useState } from 'react';
import { 
  X, 
  Building2, 
  Building, 
  MapPin, 
  Edit2, 
  Archive, 
  RotateCcw, 
  Plus, 
  AlertTriangle, 
  Users, 
  Trash2,
  Loader2
} from 'lucide-react';
import type { Property, PropertyUnit, Tenancy } from '../../types';
import { formatINR, formatDateIN } from '../../services/tenantService';

interface PropertyDetailsModalProps {
  isOpen: boolean;
  property: Property | null;
  units: PropertyUnit[];
  tenancies: Tenancy[];
  onClose: () => void;
  onEditProperty: (property: Property) => void;
  onAddUnit: (property: Property) => void;
  onEditUnit: (unit: PropertyUnit) => void;
  onDeleteUnit: (unitId: string, propertyId: string) => Promise<void>;
  onToggleArchive: (propertyId: string, currentArchiveStatus: boolean) => Promise<void>;
}

export const PropertyDetailsModal: React.FC<PropertyDetailsModalProps> = ({
  isOpen,
  property,
  units,
  tenancies,
  onClose,
  onEditProperty,
  onAddUnit,
  onEditUnit,
  onDeleteUnit,
  onToggleArchive,
}) => {
  const [isArchiving, setIsArchiving] = useState(false);
  const [deletingUnitId, setDeletingUnitId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmArchive, setConfirmArchive] = useState(false);

  if (!isOpen || !property) return null;

  const propertyUnits = units.filter(u => u.property_id === property.id);
  const propertyTenancies = tenancies.filter(t => t.property_id === property.id && t.status === 'active');
  const totalUnits = propertyUnits.length || 1;
  const occupiedUnits = propertyTenancies.length;
  const occupancyRate = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;
  const isArchived = Boolean(property.is_archived);

  const handleToggleArchive = async () => {
    setIsArchiving(true);
    setActionError(null);
    try {
      await onToggleArchive(property.id, isArchived);
      setConfirmArchive(false);
      onClose();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to update archive status.');
    } finally {
      setIsArchiving(false);
    }
  };

  const handleDeleteUnit = async (unitId: string) => {
    if (!window.confirm('Are you sure you want to delete this unit?')) return;
    setDeletingUnitId(unitId);
    setActionError(null);
    try {
      await onDeleteUnit(unitId, property.id);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete unit.');
    } finally {
      setDeletingUnitId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-navy-900 rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-elevated border border-slate-200 dark:border-navy-800 relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200 dark:border-navy-800">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider bg-teal-100 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300 border border-teal-300 dark:border-teal-800">
                  {property.property_type}
                </span>
                {isArchived && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                    Archived
                  </span>
                )}
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                {property.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{property.address}, {property.city}, {property.state} - {property.pincode}</span>
              </p>
            </div>
          </div>

          {/* Quick Property Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onEditProperty(property)}
              className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit Property</span>
            </button>
            <button
              onClick={() => setConfirmArchive(true)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl border flex items-center gap-1.5 transition-colors ${
                isArchived
                  ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                  : 'border-slate-200 dark:border-navy-700 text-slate-600 dark:text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30'
              }`}
            >
              {isArchived ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore</span>
                </>
              ) : (
                <>
                  <Archive className="w-3.5 h-3.5" />
                  <span>Archive</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Action Error Notification */}
        {actionError && (
          <div className="my-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Archive Confirmation Banner */}
        {confirmArchive && (
          <div className="my-4 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                {isArchived ? 'Restore this property?' : 'Archive this property?'}
              </p>
              <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
                {isArchived
                  ? 'This will make the property active again in your primary management roster.'
                  : 'Archived properties remain in your records for historical audit but are hidden from the active list.'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setConfirmArchive(false)}
                className="px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-navy-800/60 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleToggleArchive}
                disabled={isArchiving}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5"
              >
                {isArchiving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>Confirm {isArchived ? 'Restore' : 'Archive'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Occupancy & Financial Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-6">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Occupancy</span>
            <p className="text-lg font-bold text-slate-900 dark:text-white mt-1">
              {occupancyRate}%
            </p>
            <p className="text-[10px] text-slate-500">{occupiedUnits} of {totalUnits} units leased</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Standard Rent</span>
            <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {formatINR(property.monthly_rent || 0)}
            </p>
            <p className="text-[10px] text-slate-500">Per month</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Security Deposit</span>
            <p className="text-lg font-bold text-teal-600 dark:text-teal-400 mt-1">
              {formatINR(property.security_deposit || 0)}
            </p>
            <p className="text-[10px] text-slate-500">Escrow standard</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Units Count</span>
            <p className="text-lg font-bold text-slate-900 dark:text-white mt-1">
              {propertyUnits.length > 0 ? propertyUnits.length : 1}
            </p>
            <p className="text-[10px] text-slate-500">Registered</p>
          </div>
        </div>

        {property.description && (
          <div className="mb-6 p-4 rounded-2xl bg-slate-50/80 dark:bg-navy-950/40 border border-slate-200 dark:border-navy-800 text-xs text-slate-600 dark:text-slate-300">
            <strong className="text-slate-800 dark:text-slate-200 block mb-1">About Property:</strong>
            {property.description}
          </div>
        )}

        {/* Units Management Section */}
        <div className="space-y-4 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <Building className="w-4 h-4 text-teal-500" />
                <span>Units in this Property</span>
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Manage door numbers, floor plans, and individual vacancy
              </p>
            </div>
            <button
              onClick={() => onAddUnit(property)}
              className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Unit</span>
            </button>
          </div>

          {propertyUnits.length === 0 ? (
            <div className="p-6 text-center rounded-2xl border border-dashed border-slate-200 dark:border-navy-800 text-slate-500 dark:text-slate-400">
              <p className="text-xs font-medium">Default primary unit: {property.unit_number || 'Unit 1'}</p>
              <p className="text-[11px] mt-1 text-slate-400">Add sub-units (e.g. Flat 101, Flat 102) to manage individual tenancies.</p>
            </div>
          ) : (
            <div className="border border-slate-200 dark:border-navy-800 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-navy-800">
              {propertyUnits.map((u) => {
                const unitTenancy = tenancies.find(t => t.property_unit_id === u.id && t.status === 'active');
                const isOccupied = u.occupancy_status === 'occupied' || Boolean(unitTenancy);
                const isMaintenance = u.occupancy_status === 'maintenance';

                return (
                  <div key={u.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-navy-850/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold text-xs">
                        {u.unit_number.slice(0, 3)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-900 dark:text-white">
                            Unit {u.unit_number}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isOccupied
                              ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                              : isMaintenance
                              ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                              : 'bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300'
                          }`}>
                            {isOccupied ? 'Occupied' : isMaintenance ? 'Maintenance' : 'Vacant'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {u.bedrooms} Bed &bull; {u.bathrooms} Bath &bull; Rent: {formatINR(u.monthly_rent || property.monthly_rent || 0)}/mo
                          {unitTenancy ? ` • Leased to ${unitTenancy.tenant?.full_name || unitTenancy.tenant?.email || 'Tenant'}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onEditUnit(u)}
                        className="p-1.5 text-slate-500 hover:text-teal-600 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-lg transition-colors"
                        title="Edit Unit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteUnit(u.id)}
                        disabled={deletingUnitId === u.id || isOccupied}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                        title={isOccupied ? 'Cannot delete occupied unit' : 'Delete Unit'}
                      >
                        {deletingUnitId === u.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Tenancies on this property */}
        <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-navy-800">
          <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
            <Users className="w-4 h-4 text-teal-500" />
            <span>Active Leases on this Property ({propertyTenancies.length})</span>
          </h4>

          {propertyTenancies.length === 0 ? (
            <p className="text-xs text-slate-400 italic">No active leases currently assigned to this property.</p>
          ) : (
            <div className="space-y-2">
              {propertyTenancies.map((t) => (
                <div key={t.id} className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {t.tenant?.full_name || t.tenant?.email || 'Tenant'}
                    </span>
                    <p className="text-[11px] text-slate-400 font-mono">
                      {t.tenant?.email} &bull; Lease started: {formatDateIN(t.start_date)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {formatINR(t.rent_amount)}/mo
                    </span>
                    <span className="block text-[10px] text-slate-400">Due {t.due_day_of_month}th</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
