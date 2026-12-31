import React, { useState } from 'react';
import { ShieldPlus, Trash2, Check, Plus, X, Edit3 } from 'lucide-react';

export const COMMAND_CENTER_VIEWS = [
  { id: 'projects', label: 'Projects' },
  { id: 'casestudies', label: 'Case Studies' },
  { id: 'logo-marquee', label: 'Logo Marquee' },
  { id: 'marketing', label: 'Marketing & Ads' },
  { id: 'automation', label: 'Automation' },
  { id: 'chat', label: 'Live Chat' },
  { id: 'story-slides', label: 'Hero Reels' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'leads', label: 'Inquiries & Leads' },
  { id: 'team', label: 'Team & Roles' },
  { id: 'settings', label: 'System Settings' },
] as const;

export const COMMAND_CENTER_ACTIONS = [
  { id: 'project_create', label: 'Create Projects' },
  { id: 'project_edit', label: 'Edit Projects' },
  { id: 'project_delete', label: 'Delete Projects' },
  { id: 'category_manage', label: 'Manage Categories' },
  { id: 'chat_reply', label: 'Reply in Live Chat' },
  { id: 'chat_email_handoff', label: 'Send Chat via Email' },
  { id: 'lead_status_update', label: 'Update Lead Status' },
  { id: 'review_moderate', label: 'Moderate Reviews' },
  { id: 'review_sync', label: 'Sync Google Reviews' },
  { id: 'marketing_manage', label: 'Manage Campaigns' },
  { id: 'automation_run', label: 'Trigger Automations' },
  { id: 'content_edit', label: 'Edit Reels & Logos' },
  { id: 'user_manage', label: 'Manage Users & Roles' },
] as const;

export interface CustomRoleDefinition {
  id: string;
  name: string;
  description: string;
  views: string[];
  actions: string[];
}

const STORAGE_KEY = 'cns_custom_command_center_roles_v1';

export function loadCustomRoles(): CustomRoleDefinition[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomRoles(roles: CustomRoleDefinition[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(roles));
  } catch {
    // ignore storage quota errors
  }
}

interface DynamicRolesManagerProps {
  customRoles: CustomRoleDefinition[];
  onChangeRoles: (roles: CustomRoleDefinition[]) => void;
}

export const DynamicRolesManager: React.FC<DynamicRolesManagerProps> = ({
  customRoles,
  onChangeRoles,
}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [views, setViews] = useState<string[]>(['projects']);
  const [actions, setActions] = useState<string[]>(['project_edit']);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setViews(['projects']);
    setActions(['project_edit']);
    setIsFormOpen(false);
  };

  const toggleItem = (list: string[], id: string, setter: (next: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    const slug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    const id = editingId || `custom_${slug || Date.now()}`;
    const nextRole: CustomRoleDefinition = {
      id,
      name: cleanName,
      description: description.trim() || `Custom role for ${cleanName}`,
      views,
      actions,
    };
    const nextList = editingId
      ? customRoles.map((r) => (r.id === editingId ? nextRole : r))
      : [...customRoles.filter((r) => r.id !== id), nextRole];
    saveCustomRoles(nextList);
    onChangeRoles(nextList);
    resetForm();
  };

  const handleEdit = (role: CustomRoleDefinition) => {
    setEditingId(role.id);
    setName(role.name);
    setDescription(role.description);
    setViews(role.views);
    setActions(role.actions);
    setIsFormOpen(true);
  };

  const handleDelete = (id: string) => {
    if (!window.confirm('Delete this custom role?')) return;
    const nextList = customRoles.filter((r) => r.id !== id);
    saveCustomRoles(nextList);
    onChangeRoles(nextList);
  };

  return (
    <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldPlus className="w-5 h-5 text-indigo-600 dark:text-cyan-400" />
            <span>Dynamic Custom Roles &amp; Permissions</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Create custom roles with exact Command Center views and action permissions, then assign them to any user below.
          </p>
        </div>
        <button
          type="button"
          onClick={() => (isFormOpen ? resetForm() : setIsFormOpen(true))}
          className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          {isFormOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{isFormOpen ? 'Cancel' : 'Create Custom Role'}</span>
        </button>
      </div>

      {isFormOpen && (
        <form
          onSubmit={handleSave}
          className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                Role Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sales Support"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short summary of access scope"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <span className="block text-[10px] font-mono uppercase font-bold text-slate-500 dark:text-slate-400 mb-1.5">
              Allowed Command Center Views
            </span>
            <div className="flex flex-wrap gap-1.5">
              {COMMAND_CENTER_VIEWS.map((v) => {
                const active = views.includes(v.id);
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => toggleItem(views, v.id, setViews)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer border transition-colors ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    <span>{v.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-[10px] font-mono uppercase font-bold text-slate-500 dark:text-slate-400 mb-1.5">
              Allowed Buttons &amp; Actions
            </span>
            <div className="flex flex-wrap gap-1.5">
              {COMMAND_CENTER_ACTIONS.map((a) => {
                const active = actions.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => toggleItem(actions, a.id, setActions)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer border transition-colors ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    <span>{a.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
            >
              {editingId ? 'Update Role' : 'Save Role'}
            </button>
          </div>
        </form>
      )}

      {customRoles.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {customRoles.map((role) => (
            <div
              key={role.id}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{role.name}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{role.description}</div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleEdit(role)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 dark:hover:text-cyan-400 cursor-pointer"
                    title="Edit role"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(role.id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 cursor-pointer"
                    title="Delete role"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="text-[10px] font-mono text-slate-600 dark:text-slate-300">
                Views: {role.views.join(', ') || 'none'} • Actions: {role.actions.length}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          No custom roles created yet. Click <strong>Create Custom Role</strong> to define one dynamically.
        </p>
      )}
    </div>
  );
};
