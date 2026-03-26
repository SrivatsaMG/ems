import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import Papa from "papaparse";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from "recharts";
import {
  LogOut, Plus, Upload, Trash2, RefreshCw, AlertTriangle, ShieldCheck,
  FileSpreadsheet, CheckCircle2, Activity, Search, Pencil, Users, X, FileDown
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  useAdminEvents, useCreateEvent, useUpdateEvent,
  useAdminCandidates, useCreateCandidate, useDeleteCandidate,
  useEventResults, useResetVotes, useUploadCitizens,
  useAdminCitizens, useAddCitizen, useUpdateCitizen, useDeleteCitizen
} from "@/hooks/use-admin";
import { Citizen, UploadCitizensResponse } from "@/types/api";

type TabId = "events" | "candidates" | "citizens" | "upload" | "results" | "reset";

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<TabId>("events");

  useEffect(() => {
    if (!localStorage.getItem("sams_admin_token")) {
      setLocation("/admin");
    }
  }, [setLocation]);

  const handleLogout = () => {
    localStorage.removeItem("sams_admin_token");
    setLocation("/admin");
  };

  const tabs = [
    { id: "events", label: "Events Management" },
    { id: "candidates", label: "Candidates" },
    { id: "citizens", label: "Citizens Registry" },
    { id: "upload", label: "Upload Citizens" },
    { id: "results", label: "Live Results" },
    { id: "reset", label: "System Reset" },
  ] as const;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
      <aside className="w-full md:w-64 border-r border-border bg-card/50 flex-shrink-0 flex flex-col">
        <div className="p-6 border-b border-border flex items-center gap-3">
          <ShieldCheck className="text-primary w-8 h-8" />
          <div>
            <h2 className="font-bold text-lg leading-tight">SAMS Admin</h2>
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Control Panel</p>
          </div>
        </div>
        <nav className="p-4 flex-1 space-y-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full text-left px-4 py-3 rounded-xl transition-all font-medium text-sm ${
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                  : "text-muted-foreground hover:bg-secondary hover:text-secondary-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-border mt-auto">
          <Button variant="ghost" className="w-full justify-start text-muted-foreground hover:text-destructive" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            End Session
          </Button>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-10 overflow-y-auto">
        <div className="max-w-5xl mx-auto">
          {activeTab === "events" && <EventsTab />}
          {activeTab === "candidates" && <CandidatesTab />}
          {activeTab === "citizens" && <CitizensTab />}
          {activeTab === "upload" && <UploadTab onUploaded={() => setActiveTab("citizens")} />}
          {activeTab === "results" && <ResultsTab />}
          {activeTab === "reset" && <ResetTab />}
        </div>
      </main>
    </div>
  );
}

function EventsTab() {
  const { data: events, isLoading } = useAdminEvents();
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [maxVotes, setMaxVotes] = useState(1);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createEvent.mutateAsync({ title, description: desc, max_votes_per_citizen: maxVotes });
    setIsDialogOpen(false);
    setTitle("");
    setDesc("");
    setMaxVotes(1);
  };

  const toggleActive = async (id: string, currentStatus: boolean) => {
    await updateEvent.mutateAsync({ id, is_active: !currentStatus });
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Events Management</h1>
          <p className="text-muted-foreground">Create and manage voting events.</p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" /> New Event
        </Button>
      </div>

      <div className="grid gap-4">
        {isLoading && <p className="text-muted-foreground">Loading events...</p>}
        {events?.map((event) => (
          <Card key={event.id} className={event.is_active ? "border-primary/50 shadow-primary/10" : ""}>
            <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="text-xl font-bold">{event.title}</h3>
                  {event.is_active && <Badge variant="default">ACTIVE</Badge>}
                </div>
                <p className="text-muted-foreground text-sm">{event.description}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs font-mono bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                    {event.max_votes_per_citizen ?? 1} vote{(event.max_votes_per_citizen ?? 1) !== 1 ? "s" : ""} per citizen
                  </span>
                </div>
              </div>
              <Button
                variant={event.is_active ? "secondary" : "default"}
                onClick={() => toggleActive(event.id, event.is_active)}
                disabled={updateEvent.isPending}
              >
                {event.is_active ? "Deactivate" : "Activate"}
              </Button>
            </CardContent>
          </Card>
        ))}
        {events?.length === 0 && (
          <div className="text-center py-12 border-2 border-dashed border-border rounded-2xl text-muted-foreground">
            No events found. Create one to get started.
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Event</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Event Title</label>
              <Input required value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Chief of Medicine Election" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Description</label>
              <Input value={desc} onChange={e => setDesc(e.target.value)} placeholder="Brief description..." />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Votes per Citizen</label>
              <p className="text-xs text-muted-foreground">How many votes each citizen can cast in this election (1 = radio button, 2+ = checkboxes with counters)</p>
              <Input
                type="number"
                min={1}
                max={100}
                required
                value={maxVotes}
                onChange={e => setMaxVotes(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-32"
              />
            </div>
            <DialogFooter className="mt-6">
              <Button type="button" variant="ghost" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createEvent.isPending}>
                {createEvent.isPending ? "Creating..." : "Create Event"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CandidatesTab() {
  const { data: events } = useAdminEvents();
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const { data: candidates, isLoading } = useAdminCandidates(selectedEventId);
  const createCandidate = useCreateCandidate();
  const deleteCandidate = useDeleteCandidate();
  const [newName, setNewName] = useState("");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !newName.trim()) return;
    await createCandidate.mutateAsync({ eventId: selectedEventId, name: newName.trim() });
    setNewName("");
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div>
        <h1 className="text-3xl font-bold">Candidates</h1>
        <p className="text-muted-foreground">Add and manage candidates for each event.</p>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Select Event</label>
        <select
          className="w-full h-12 rounded-xl border border-border bg-card px-4 text-sm focus:ring-2 focus:ring-primary focus:outline-none appearance-none"
          value={selectedEventId}
          onChange={e => setSelectedEventId(e.target.value)}
        >
          <option value="" disabled>-- Select an event --</option>
          {events?.map(ev => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
        </select>
      </div>

      {selectedEventId && (
        <div className="space-y-4">
          <form onSubmit={handleAdd} className="flex gap-2">
            <Input
              placeholder="Candidate name..."
              value={newName}
              onChange={e => setNewName(e.target.value)}
              className="flex-1"
            />
            <Button type="submit" disabled={!newName.trim() || createCandidate.isPending}>
              <Plus className="w-4 h-4 mr-2" /> Add
            </Button>
          </form>

          <Card>
            <CardContent className="p-0 divide-y divide-border">
              {isLoading && (
                <div className="py-8 flex justify-center text-muted-foreground gap-2">
                  <Activity className="w-4 h-4 animate-pulse" /> Loading...
                </div>
              )}
              {candidates?.map(cand => (
                <div key={cand.id} className="p-4 flex items-center justify-between hover:bg-secondary/30 transition-colors">
                  <span className="font-medium">{cand.name}</span>
                  <Button
                    variant="ghost" size="icon"
                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    onClick={() => deleteCandidate.mutate({ eventId: selectedEventId, candidateId: cand.id })}
                    disabled={deleteCandidate.isPending}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
              {candidates?.length === 0 && (
                <div className="p-6 text-center text-muted-foreground">No candidates added yet.</div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function CitizensTab() {
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading, refetch } = useAdminCitizens(search, page);
  const addCitizen = useAddCitizen();
  const updateCitizen = useUpdateCitizen();
  const deleteCitizen = useDeleteCitizen();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingCitizen, setEditingCitizen] = useState<Citizen | null>(null);
  const [formCitizenId, setFormCitizenId] = useState("");
  const [formName, setFormName] = useState("");
  const [formError, setFormError] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<Citizen | null>(null);

  const totalPages = data ? Math.ceil(data.total / 50) : 1;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const clearSearch = () => {
    setSearchInput("");
    setSearch("");
    setPage(1);
  };

  const openAdd = () => {
    setFormCitizenId("");
    setFormName("");
    setFormError("");
    setIsAddOpen(true);
  };

  const openEdit = (citizen: Citizen) => {
    setEditingCitizen(citizen);
    setFormCitizenId(citizen.citizen_id);
    setFormName(citizen.name);
    setFormError("");
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    try {
      await addCitizen.mutateAsync({ citizen_id: formCitizenId.trim(), name: formName.trim() });
      setIsAddOpen(false);
    } catch (err: any) {
      setFormError(err.message || "Failed to add citizen");
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCitizen) return;
    setFormError("");
    try {
      await updateCitizen.mutateAsync({ id: editingCitizen.id, citizen_id: formCitizenId.trim(), name: formName.trim() });
      setEditingCitizen(null);
    } catch (err: any) {
      setFormError(err.message || "Failed to update citizen");
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    await deleteCitizen.mutateAsync(deleteConfirm.id);
    setDeleteConfirm(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Citizens Registry</h1>
          <p className="text-muted-foreground">
            {data ? `${data.total} registered citizen${data.total !== 1 ? "s" : ""}` : "Loading..."}
          </p>
          <p className="text-xs text-muted-foreground mt-1 font-mono">Citizen IDs must be numbers 1–9999</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" /> Refresh
          </Button>
          <Button onClick={openAdd}>
            <Plus className="w-4 h-4 mr-2" /> Add Citizen
          </Button>
        </div>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            className="pl-9 pr-9"
            placeholder="Search by ID or name..."
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
          />
          {searchInput && (
            <button type="button" onClick={clearSearch} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <Button type="submit" variant="secondary">Search</Button>
      </form>

      <Card>
        <CardContent className="p-0">
          {isLoading && (
            <div className="py-16 flex justify-center items-center text-muted-foreground gap-3">
              <Users className="w-5 h-5 animate-pulse" /> Loading citizens...
            </div>
          )}
          {!isLoading && data?.citizens.length === 0 && (
            <div className="py-16 text-center text-muted-foreground">
              {search ? `No citizens found matching "${search}"` : "No citizens registered yet."}
            </div>
          )}
          {!isLoading && data && data.citizens.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/50">
                    <th className="px-6 py-4 text-left font-semibold text-muted-foreground uppercase tracking-wider text-xs">Citizen ID</th>
                    <th className="px-6 py-4 text-left font-semibold text-muted-foreground uppercase tracking-wider text-xs">Full Name</th>
                    <th className="px-6 py-4 text-right font-semibold text-muted-foreground uppercase tracking-wider text-xs">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.citizens.map((citizen) => (
                    <tr key={citizen.id} className="hover:bg-secondary/20 transition-colors group">
                      <td className="px-6 py-4 font-mono text-primary font-medium">{citizen.citizen_id}</td>
                      <td className="px-6 py-4 font-medium">{citizen.name}</td>
                      <td className="px-6 py-4">
                        <div className="flex gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost" size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10"
                            onClick={() => openEdit(citizen)}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost" size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            onClick={() => setDeleteConfirm(citizen)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {data && totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      )}

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Plus className="w-5 h-5" /> Add New Citizen</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Citizen ID <span className="text-muted-foreground text-xs">(number 1–9999)</span></label>
              <Input
                required
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={formCitizenId}
                onChange={e => setFormCitizenId(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="e.g. 42"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Full Name</label>
              <Input required value={formName} onChange={e => setFormName(e.target.value)} placeholder="e.g. John Doe" />
            </div>
            {formError && <p className="text-destructive text-sm">{formError}</p>}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setIsAddOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={addCitizen.isPending}>
                {addCitizen.isPending ? "Adding..." : "Add Citizen"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingCitizen} onOpenChange={(open) => !open && setEditingCitizen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Pencil className="w-5 h-5" /> Edit Citizen</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Citizen ID <span className="text-muted-foreground text-xs">(number 1–9999)</span></label>
              <Input
                required
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={formCitizenId}
                onChange={e => setFormCitizenId(e.target.value.replace(/\D/g, "").slice(0, 4))}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Full Name</label>
              <Input required value={formName} onChange={e => setFormName(e.target.value)} />
            </div>
            {formError && <p className="text-destructive text-sm">{formError}</p>}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setEditingCitizen(null)}>Cancel</Button>
              <Button type="submit" disabled={updateCitizen.isPending}>
                {updateCitizen.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteConfirm} onOpenChange={(open) => !open && setDeleteConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="w-5 h-5" /> Delete Citizen
            </DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">
            Are you sure you want to delete <strong>{deleteConfirm?.name}</strong> (ID: {deleteConfirm?.citizen_id})? This cannot be undone.
          </p>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteCitizen.isPending}>
              {deleteCitizen.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function UploadTab({ onUploaded }: { onUploaded: () => void }) {
  const uploadCitizens = useUploadCitizens();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<any[]>([]);
  const [result, setResult] = useState<UploadCitizensResponse | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setResult(null);
    Papa.parse(f, {
      header: true,
      skipEmptyLines: true,
      preview: 5,
      complete: (res) => setPreview(res.data as any[]),
    });
  };

  const handleUpload = async () => {
    if (!file) return;
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const payload = (results.data as any[]).map((row) => ({
            citizen_id: row.citizen_id || row.id || row.CitizenID || "",
            name: row.name || row.Name || "",
          })).filter(c => c.citizen_id && c.name);

          const res = await uploadCitizens.mutateAsync(payload);
          setResult(res);
          setFile(null);
          setPreview([]);
        } catch (error) {
          console.error(error);
          alert("Upload failed.");
        }
      },
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div>
        <h1 className="text-3xl font-bold">Upload Citizens</h1>
        <p className="text-muted-foreground">Import voter registry via CSV. Citizen IDs must be numbers 1–9999.</p>
      </div>

      <Card>
        <CardContent className="p-8">
          <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-border rounded-2xl bg-secondary/20 hover:bg-secondary/40 transition-colors">
            <FileSpreadsheet className="w-12 h-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">Select CSV File</p>
            <p className="text-sm text-muted-foreground mb-6 text-center max-w-sm">
              File must contain <code className="bg-background px-1 rounded">citizen_id</code> (1–9999) and <code className="bg-background px-1 rounded">name</code> columns.
            </p>
            <Input type="file" accept=".csv" className="max-w-xs border-dashed" onChange={handleFile} />
          </div>

          {preview.length > 0 && (
            <div className="mt-6">
              <p className="text-sm text-muted-foreground mb-2">Preview (first 5 rows):</p>
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full text-sm">
                  <thead className="bg-secondary/50">
                    <tr>
                      {Object.keys(preview[0]).map(k => (
                        <th key={k} className="px-4 py-2 text-left text-xs font-semibold text-muted-foreground uppercase">{k}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {preview.map((row, i) => (
                      <tr key={i}>
                        {Object.values(row).map((v, j) => (
                          <td key={j} className="px-4 py-2 font-mono text-xs">{String(v)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Button onClick={handleUpload} className="mt-4" disabled={uploadCitizens.isPending}>
                <Upload className="w-4 h-4 mr-2" />
                {uploadCitizens.isPending ? "Uploading..." : "Upload Citizens"}
              </Button>
            </div>
          )}

          {result && (
            <div className="mt-6 p-6 border border-border rounded-2xl bg-secondary/20 space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
                <span className="font-semibold text-green-500">Upload Complete</span>
              </div>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-3 bg-background rounded-xl border border-border">
                  <p className="text-2xl font-bold text-primary">{result.inserted}</p>
                  <p className="text-xs text-muted-foreground">Inserted</p>
                </div>
                <div className="p-3 bg-background rounded-xl border border-border">
                  <p className="text-2xl font-bold text-muted-foreground">{result.skipped}</p>
                  <p className="text-xs text-muted-foreground">Skipped</p>
                </div>
                <div className="p-3 bg-background rounded-xl border border-border">
                  <p className="text-2xl font-bold">{result.total}</p>
                  <p className="text-xs text-muted-foreground">Total</p>
                </div>
              </div>
              {result.errors && result.errors.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-destructive font-mono">Validation errors:</p>
                  {result.errors.slice(0, 5).map((err, i) => (
                    <p key={i} className="text-xs text-destructive font-mono">{err}</p>
                  ))}
                </div>
              )}
              <Button variant="outline" onClick={onUploaded}>View Registry</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

const COLORS = ["#6366f1", "#8b5cf6", "#a78bfa", "#c4b5fd", "#ddd6fe", "#818cf8", "#4f46e5"];

function ResultsTab() {
  const { data: events } = useAdminEvents();
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const { data: results, isLoading } = useEventResults(selectedEventId);

  const exportPDF = () => {
    if (!results) return;
    const doc = new jsPDF();
    doc.text(`Results: ${results.event_title}`, 14, 16);
    doc.text(`Total Votes: ${results.total_votes}`, 14, 24);
    autoTable(doc, {
      startY: 30,
      head: [["Candidate", "Votes", "Percentage"]],
      body: results.results.map(r => [
        r.candidate_name,
        r.vote_count,
        results.total_votes > 0 ? `${((r.vote_count / results.total_votes) * 100).toFixed(1)}%` : "0%",
      ]),
    });
    doc.save(`results-${results.event_title}.pdf`);
  };

  const exportExcel = () => {
    if (!results) return;
    const ws = XLSX.utils.json_to_sheet(results.results.map(r => ({
      Candidate: r.candidate_name,
      Votes: r.vote_count,
      Percentage: results.total_votes > 0 ? `${((r.vote_count / results.total_votes) * 100).toFixed(1)}%` : "0%",
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Results");
    XLSX.writeFile(wb, `results-${results.event_title}.xlsx`);
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div>
        <h1 className="text-3xl font-bold">Live Results</h1>
        <p className="text-muted-foreground">Real-time vote counts. Auto-refreshes every 10 seconds.</p>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Select Event</label>
        <select
          className="w-full h-12 rounded-xl border border-border bg-card px-4 text-sm focus:ring-2 focus:ring-primary focus:outline-none appearance-none"
          value={selectedEventId}
          onChange={e => setSelectedEventId(e.target.value)}
        >
          <option value="" disabled>-- Select an event --</option>
          {events?.map(ev => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
        </select>
      </div>

      {selectedEventId && results && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">{results.event_title}</h2>
              <p className="text-muted-foreground text-sm font-mono">{results.total_votes} total vote{results.total_votes !== 1 ? "s" : ""}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={exportPDF}>
                <FileDown className="w-4 h-4 mr-2" /> PDF
              </Button>
              <Button variant="outline" size="sm" onClick={exportExcel}>
                <FileDown className="w-4 h-4 mr-2" /> Excel
              </Button>
            </div>
          </div>

          {results.results.length > 0 ? (
            <>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={results.results} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="candidate_name" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "12px" }}
                      labelStyle={{ color: "hsl(var(--foreground))" }}
                    />
                    <Bar dataKey="vote_count" name="Votes" radius={[8, 8, 0, 0]}>
                      {results.results.map((_, index) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <Card>
                <CardContent className="p-0">
                  <table className="w-full text-sm">
                    <thead className="border-b border-border bg-secondary/50">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase">Candidate</th>
                        <th className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase">Votes</th>
                        <th className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase">Share</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {results.results.sort((a, b) => b.vote_count - a.vote_count).map((r, i) => (
                        <tr key={r.candidate_id} className="hover:bg-secondary/20 transition-colors">
                          <td className="px-6 py-4 font-medium">
                            {i === 0 && results.total_votes > 0 && <span className="text-yellow-500 mr-2">🥇</span>}
                            {r.candidate_name}
                          </td>
                          <td className="px-6 py-4 text-right font-bold tabular-nums">{r.vote_count}</td>
                          <td className="px-6 py-4 text-right font-mono text-muted-foreground">
                            {results.total_votes > 0 ? `${((r.vote_count / results.total_votes) * 100).toFixed(1)}%` : "0%"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </>
          ) : (
            <div className="py-12 text-center text-muted-foreground border-2 border-dashed border-border rounded-2xl">
              No results yet. Votes will appear here as they are cast.
            </div>
          )}
        </div>
      )}

      {selectedEventId && isLoading && (
        <div className="py-12 flex justify-center text-muted-foreground gap-2">
          <Activity className="w-5 h-5 animate-pulse" /> Loading results...
        </div>
      )}
    </div>
  );
}

function ResetTab() {
  const { data: events } = useAdminEvents();
  const resetVotes = useResetVotes();
  const [selectedEventId, setSelectedEventId] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleReset = async () => {
    if (!selectedEventId) return;
    await resetVotes.mutateAsync(selectedEventId);
    setIsDialogOpen(false);
    setSelectedEventId("");
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div>
        <h1 className="text-3xl font-bold">System Reset</h1>
        <p className="text-muted-foreground">Danger zone — irreversible data operations.</p>
      </div>

      <Card className="border-destructive/30 bg-destructive/5">
        <CardHeader>
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-destructive" />
            <CardTitle className="text-destructive">Reset Event Votes</CardTitle>
          </div>
          <CardDescription>
            This action will permanently delete all votes cast in the selected event. This cannot be undone.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="w-full sm:max-w-md">
            <select
              className="w-full h-12 rounded-xl border border-destructive/50 bg-card px-4 text-sm focus:ring-2 focus:ring-destructive focus:outline-none appearance-none"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
            >
              <option value="" disabled>-- Select Event to Reset --</option>
              {events?.map(ev => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
            </select>
          </div>
          <Button variant="destructive" disabled={!selectedEventId} onClick={() => setIsDialogOpen(true)}>
            PURGE DATA
          </Button>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="border-destructive shadow-[0_0_50px_rgba(255,0,0,0.15)]">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" /> Confirm Data Purge
            </DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">
            Are you absolutely sure? This will delete ALL votes for this event. The action is immediate and non-reversible.
          </p>
          <DialogFooter className="mt-6">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReset} disabled={resetVotes.isPending}>
              {resetVotes.isPending ? "Purging..." : "Yes, Purge All Votes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
