
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  ChartNoAxesCombined,
  LogOut,
  Plus,
  BriefcaseBusiness,
  X,
  RefreshCw,
  UserPlus,
  Pencil,
  Trash2
} from "lucide-react";
import api from "./services/api";

const emptyJob = {
  title: "",
  description: "",
  location: "",
  employeeId: "",
  scheduledDate: "",
  amount: ""
};

const emptyEmployee = {
  name: "",
  phone: "",
  role: "Field Staff",
  status: "Active"
};

const jobStatuses = [
  "Pending",
  "In Progress",
  "Completed",
  "Cancelled"
];

function toLocalDateTime(value) {
  if (!value) return "";

  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

export default function App() {
  const [token, setToken] = useState(
    localStorage.getItem("fieldops_token")
  );

  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("fieldops_user") || "null")
  );

  const [email, setEmail] = useState("owner@test.com");
  const [password, setPassword] = useState("");

  const [jobs, setJobs] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [page, setPage] = useState("Overview");

  const [loading, setLoading] = useState(false);
  const [savingJob, setSavingJob] = useState(false);
  const [savingEmployee, setSavingEmployee] = useState(false);

  const [showJobForm, setShowJobForm] = useState(false);
  const [showEmployeeForm, setShowEmployeeForm] = useState(false);

  const [editingJob, setEditingJob] = useState(null);
  const [editingEmployee, setEditingEmployee] = useState(null);

  const [jobForm, setJobForm] = useState(emptyJob);
  const [employeeForm, setEmployeeForm] = useState(emptyEmployee);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = async () => {
    try {
      setError("");

      const [jobResponse, employeeResponse] = await Promise.all([
        api.get("/jobs"),
        api.get("/employees")
      ]);

      setJobs(jobResponse.data.jobs || []);
      setEmployees(employeeResponse.data.employees || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load dashboard data"
      );
    }
  };

  useEffect(() => {
    if (token) loadData();
  }, [token]);

  const login = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await api.post("/auth/login", {
        email,
        password
      });

      localStorage.setItem("fieldops_token", response.data.token);
      localStorage.setItem(
        "fieldops_user",
        JSON.stringify(response.data.user)
      );

      setToken(response.data.token);
      setUser(response.data.user);
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("fieldops_token");
    localStorage.removeItem("fieldops_user");

    setToken(null);
    setUser(null);
    setJobs([]);
    setEmployees([]);
  };

  const updateJobForm = (e) => {
    const { name, value } = e.target;

    setJobForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const updateEmployeeForm = (e) => {
    const { name, value } = e.target;

    setEmployeeForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const openCreateJob = () => {
    setEditingJob(null);
    setJobForm(emptyJob);
    setError("");
    setSuccess("");
    setShowEmployeeForm(false);
    setShowJobForm(true);
  };

  const openEditJob = (job) => {
    setEditingJob(job._id);

    setJobForm({
      title: job.title || "",
      description: job.description || "",
      location: job.location || "",
      employeeId:
        typeof job.employeeId === "object"
          ? job.employeeId?._id || ""
          : job.employeeId || "",
      scheduledDate: toLocalDateTime(job.scheduledDate),
      amount: String(job.amount ?? "")
    });

    setError("");
    setSuccess("");
    setShowEmployeeForm(false);
    setShowJobForm(true);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveJob = async (e) => {
    e.preventDefault();

    setSavingJob(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        title: jobForm.title.trim(),
        description: jobForm.description.trim(),
        location: jobForm.location.trim(),
        employeeId: jobForm.employeeId || null,
        scheduledDate: new Date(
          jobForm.scheduledDate
        ).toISOString(),
        amount: Number(jobForm.amount)
      };

      if (editingJob) {
        await api.put(`/jobs/${editingJob}`, payload);
        setSuccess("Job updated successfully!");
      } else {
        await api.post("/jobs", payload);
        setSuccess("Job created successfully!");
      }

      setJobForm(emptyJob);
      setEditingJob(null);
      setShowJobForm(false);

      await loadData();
      setPage("Jobs");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (editingJob ? "Unable to update job" : "Unable to create job")
      );
    } finally {
      setSavingJob(false);
    }
  };

  const deleteJob = async (job) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${job.title}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`/jobs/${job._id}`);

      setSuccess("Job deleted successfully!");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete job"
      );
    }
  };

  const changeJobStatus = async (jobId, status) => {
    setError("");
    setSuccess("");

    try {
      await api.put(`/jobs/${jobId}`, { status });

      setSuccess("Job status updated successfully!");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update job status"
      );
      await loadData();
    }
  };

  const openCreateEmployee = () => {
    setEditingEmployee(null);
    setEmployeeForm(emptyEmployee);
    setError("");
    setSuccess("");
    setShowJobForm(false);
    setShowEmployeeForm(true);
  };

  const openEditEmployee = (employee) => {
    setEditingEmployee(employee._id);
    setEmployeeForm({
      name: employee.name || "",
      phone: employee.phone || "",
      role: employee.role || "Field Staff",
      status: employee.status || "Active"
    });
    setError("");
    setSuccess("");
    setShowJobForm(false);
    setShowEmployeeForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveEmployee = async (e) => {
    e.preventDefault();
    setSavingEmployee(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        name: employeeForm.name.trim(),
        phone: employeeForm.phone.trim(),
        role: employeeForm.role,
        status: employeeForm.status
      };

      if (editingEmployee) {
        await api.put(`/employees/${editingEmployee}`, payload);
        setSuccess("Employee updated successfully!");
      } else {
        await api.post("/employees", payload);
        setSuccess("Employee added successfully!");
      }

      setEmployeeForm(emptyEmployee);
      setEditingEmployee(null);
      setShowEmployeeForm(false);
      await loadData();
      setPage("Employees");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (editingEmployee ? "Unable to update employee" : "Unable to add employee")
      );
    } finally {
      setSavingEmployee(false);
    }
  };

  const deleteEmployee = async (employee) => {
    const assignedActiveJobs = jobs.filter((job) => {
      const assignedId =
        typeof job.employeeId === "object"
          ? job.employeeId?._id
          : job.employeeId;

      return (
        assignedId === employee._id &&
        !["Completed", "Cancelled"].includes(job.status)
      );
    });

    if (assignedActiveJobs.length > 0) {
      setError(
        `Cannot delete ${employee.name}. This employee has ${assignedActiveJobs.length} active assigned job(s). Reassign or complete those jobs first.`
      );
      setSuccess("");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete employee "${employee.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`/employees/${employee._id}`);
      setSuccess("Employee deleted successfully!");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete employee"
      );
    }
  };

  const completedJobs = jobs.filter(
    (job) => job.status === "Completed"
  ).length;

  const pendingJobs = jobs.filter(
    (job) => job.status === "Pending"
  ).length;

  const revenue = jobs
    .filter((job) => job.status === "Completed")
    .reduce((sum, job) => sum + Number(job.amount || 0), 0);

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-5">
        <form
          onSubmit={login}
          className="bg-white w-full max-w-md rounded-2xl shadow-xl p-8"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-blue-600 text-white p-3 rounded-xl">
              <BriefcaseBusiness />
            </div>
            <div>
              <h1 className="text-2xl font-bold">FieldOps</h1>
              <p className="text-sm text-slate-500">
                Workforce management
              </p>
            </div>
          </div>

          <h2 className="text-xl font-semibold mb-2">Welcome back</h2>
          <p className="text-slate-500 text-sm mb-6">
            Sign in to manage your operations.
          </p>

          <label className="text-sm font-medium">Email</label>
          <input
            className="w-full border rounded-lg p-3 mt-2 mb-4"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label className="text-sm font-medium">Password</label>
          <input
            className="w-full border rounded-lg p-3 mt-2 mb-5"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && (
            <p className="text-red-600 text-sm mb-4">{error}</p>
          )}

          <button
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg p-3 font-semibold"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    );
  }

  const navigation = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Jobs", icon: ClipboardList },
    { name: "Employees", icon: Users },
    { name: "Analytics", icon: ChartNoAxesCombined }
  ];

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <aside className="bg-slate-950 text-white w-full md:w-64 md:min-h-screen p-5">
        <div className="flex items-center gap-3 mb-10">
          <div className="bg-blue-600 p-2 rounded-lg">
            <BriefcaseBusiness />
          </div>
          <div>
            <h1 className="text-xl font-bold">FieldOps</h1>
            <p className="text-xs text-slate-400">
              Operations platform
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-500 uppercase mb-3">
          Workspace
        </p>

        <nav className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                onClick={() => {
                  setPage(item.name);
                  setError("");
                  setSuccess("");
                  setShowJobForm(false);
                  setShowEmployeeForm(false);
                  setEditingJob(null);
                }}
                className={`w-full flex items-center gap-3 p-3 rounded-lg text-left ${
                  page === item.name
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Icon size={19} />
                {item.name}
              </button>
            );
          })}
        </nav>

        <div className="mt-10 border-t border-slate-800 pt-5">
          <p className="text-sm font-medium">{user?.name}</p>
          <p className="text-xs text-slate-400 mb-4">
            {user?.companyName}
          </p>

          <button
            onClick={logout}
            className="flex items-center gap-2 text-sm text-slate-300 hover:text-white"
          >
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-5 md:p-9 overflow-hidden">
        <header className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <p className="text-sm text-slate-500">
              Workspace / {page}
            </p>
            <h2 className="text-2xl font-bold mt-1">{page}</h2>
            <p className="text-sm text-slate-500 mt-1">
              Welcome back, {user?.name}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={loadData}
              className="bg-white border rounded-lg px-4 py-2 text-sm hover:bg-slate-100 flex items-center gap-2"
            >
              <RefreshCw size={15} />
              Refresh
            </button>

            {page === "Jobs" && (
              <button
                onClick={openCreateJob}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm flex items-center gap-2"
              >
                <Plus size={17} />
                Create Job
              </button>
            )}

            {page === "Employees" && (
              <button
                onClick={openCreateEmployee}
                className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm flex items-center gap-2"
              >
                <UserPlus size={17} />
                Add Employee
              </button>
            )}
          </div>
        </header>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg mb-5">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 p-3 rounded-lg mb-5">
            {success}
          </div>
        )}

        {showJobForm && (
          <div className="bg-white border rounded-xl p-6 mb-6 shadow-sm">
            <div className="flex justify-between items-center mb-5">
              <h3 className="font-semibold text-lg">
                {editingJob ? "Edit Job" : "Create New Job"}
              </h3>

              <button
                onClick={() => {
                  setShowJobForm(false);
                  setEditingJob(null);
                  setJobForm(emptyJob);
                }}
                className="text-slate-500 hover:text-slate-900"
                type="button"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={saveJob}>
              <div className="grid md:grid-cols-2 gap-4">
                <FormField label="Job Title">
                  <input
                    name="title"
                    value={jobForm.title}
                    onChange={updateJobForm}
                    placeholder="Office Deep Cleaning"
                    className="form-input"
                    required
                  />
                </FormField>

                <FormField label="Location">
                  <input
                    name="location"
                    value={jobForm.location}
                    onChange={updateJobForm}
                    placeholder="Guntur, Andhra Pradesh"
                    className="form-input"
                    required
                  />
                </FormField>

                <FormField label="Description">
                  <input
                    name="description"
                    value={jobForm.description}
                    onChange={updateJobForm}
                    placeholder="Describe the work"
                    className="form-input"
                  />
                </FormField>

                <FormField label="Assign Employee">
                  <select
                    name="employeeId"
                    value={jobForm.employeeId}
                    onChange={updateJobForm}
                    className="form-input"
                  >
                    <option value="">Unassigned</option>
                    {employees
                      .filter((emp) => emp.status === "Active")
                      .map((emp) => (
                        <option key={emp._id} value={emp._id}>
                          {emp.name} - {emp.role}
                        </option>
                      ))}
                  </select>
                </FormField>

                <FormField label="Scheduled Date and Time">
                  <input
                    type="datetime-local"
                    name="scheduledDate"
                    value={jobForm.scheduledDate}
                    onChange={updateJobForm}
                    className="form-input"
                    required
                  />
                </FormField>

                <FormField label="Job Amount (₹)">
                  <input
                    type="number"
                    name="amount"
                    min="0"
                    step="0.01"
                    value={jobForm.amount}
                    onChange={updateJobForm}
                    placeholder="2500"
                    className="form-input"
                    required
                  />
                </FormField>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowJobForm(false);
                    setEditingJob(null);
                    setJobForm(emptyJob);
                  }}
                  className="border rounded-lg px-5 py-2 text-sm"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingJob}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg px-5 py-2 text-sm font-semibold"
                >
                  {savingJob
                    ? "Saving..."
                    : editingJob
                      ? "Update Job"
                      : "Save Job"}
                </button>
              </div>
            </form>
          </div>
        )}

        {showEmployeeForm && (
          <div className="bg-white border rounded-xl p-6 mb-6 shadow-sm">
            <div className="flex justify-between items-center mb-5">
              <h3 className="font-semibold text-lg">{editingEmployee ? "Edit Employee" : "Add New Employee"}</h3>

              <button
                onClick={() => { setShowEmployeeForm(false); setEditingEmployee(null); setEmployeeForm(emptyEmployee); }}
                className="text-slate-500 hover:text-slate-900"
                type="button"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={saveEmployee}>
              <div className="grid md:grid-cols-2 gap-4">
                <FormField label="Employee Name">
                  <input
                    name="name"
                    value={employeeForm.name}
                    onChange={updateEmployeeForm}
                    placeholder="Enter employee name"
                    className="form-input"
                    required
                  />
                </FormField>

                <FormField label="Phone Number">
                  <input
                    name="phone"
                    type="tel"
                    value={employeeForm.phone}
                    onChange={updateEmployeeForm}
                    placeholder="9876543210"
                    className="form-input"
                    required
                  />
                </FormField>

                <FormField label="Employee Role">
                  <select
                    name="role"
                    value={employeeForm.role}
                    onChange={updateEmployeeForm}
                    className="form-input"
                  >
                    <option value="Field Staff">Field Staff</option>
                    <option value="Field Supervisor">Field Supervisor</option>
                    <option value="Manager">Manager</option>
                    <option value="Technician">Technician</option>
                    <option value="Cleaner">Cleaner</option>
                  </select>
                </FormField>

                <FormField label="Employee Status">
                  <select
                    name="status"
                    value={employeeForm.status}
                    onChange={updateEmployeeForm}
                    className="form-input"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </FormField>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowEmployeeForm(false);
                    setEditingEmployee(null);
                    setEmployeeForm(emptyEmployee);
                  }}
                  className="border rounded-lg px-5 py-2 text-sm"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingEmployee}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg px-5 py-2 text-sm font-semibold"
                >
                  {savingEmployee ? "Saving..." : editingEmployee ? "Update Employee" : "Save Employee"}
                </button>
              </div>
            </form>
          </div>
        )}

        {page === "Overview" && (
          <>
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
              {[
                ["Total Jobs", jobs.length, ClipboardList],
                ["Employees", employees.length, Users],
                ["Completed Jobs", completedJobs, ChartNoAxesCombined],
                [
                  "Completed Revenue",
                  `₹${revenue.toLocaleString("en-IN")}`,
                  BriefcaseBusiness
                ]
              ].map(([label, value, Icon]) => (
                <div
                  key={label}
                  className="bg-white rounded-xl border p-5 shadow-sm"
                >
                  <div className="flex justify-between items-center">
                    <p className="text-sm text-slate-500">{label}</p>
                    <Icon className="text-blue-600" size={21} />
                  </div>
                  <h3 className="text-3xl font-bold mt-4">{value}</h3>
                </div>
              ))}
            </div>

            <div className="bg-white border rounded-xl p-5">
              <h3 className="font-semibold text-lg mb-4">Recent Jobs</h3>
              <JobTable jobs={jobs.slice(0, 5)} />
            </div>
          </>
        )}

        {page === "Jobs" && (
          <div className="bg-white border rounded-xl p-5">
            <div className="flex justify-between mb-5">
              <h3 className="font-semibold text-lg">All Jobs</h3>
              <span className="text-sm text-slate-500">
                {jobs.length} records
              </span>
            </div>

            <JobTable
              jobs={jobs}
              onEdit={openEditJob}
              onDelete={deleteJob}
              onStatusChange={changeJobStatus}
              showActions
            />
          </div>
        )}

        {page === "Employees" && (
          <div className="bg-white border rounded-xl p-5">
            <div className="flex justify-between items-center mb-5">
              <h3 className="font-semibold text-lg">Employee Directory</h3>
              <span className="text-sm text-slate-500">
                {employees.length} employees
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="p-3">Name</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {employees.map((emp) => (
                    <tr key={emp._id} className="border-t">
                      <td className="p-3 font-medium">{emp.name}</td>
                      <td className="p-3">{emp.phone || "—"}</td>
                      <td className="p-3">{emp.role}</td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          emp.status === "Active"
                            ? "bg-green-50 text-green-700"
                            : "bg-slate-100 text-slate-600"
                        }`}>
                          {emp.status}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEditEmployee(emp)}
                            title="Edit employee"
                            className="p-2 rounded-lg text-blue-600 hover:bg-blue-50"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            onClick={() => deleteEmployee(emp)}
                            title="Delete employee"
                            className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {employees.length === 0 && (
                <p className="p-4 text-slate-500">
                  No employees found.
                </p>
              )}
            </div>
          </div>
        )}

        {page === "Analytics" && (
          <div className="bg-white border rounded-xl p-6">
            <h3 className="font-semibold text-lg mb-4">
              Business Summary
            </h3>

            <p className="text-slate-600">Total jobs: {jobs.length}</p>
            <p className="text-slate-600 mt-2">
              Completed jobs: {completedJobs}
            </p>
            <p className="text-slate-600 mt-2">
              Pending jobs: {pendingJobs}
            </p>
            <p className="text-slate-600 mt-2">
              Revenue from completed jobs: ₹
              {revenue.toLocaleString("en-IN")}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

function FormField({ label, children }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">
        {label}
      </span>
      {children}
    </label>
  );
}

function JobTable({
  jobs,
  onEdit,
  onDelete,
  onStatusChange,
  showActions = false
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-slate-50 text-slate-500">
          <tr>
            <th className="p-3">Job</th>
            <th className="p-3">Location</th>
            <th className="p-3">Employee</th>
            <th className="p-3">Amount</th>
            <th className="p-3">Status</th>
            {showActions && <th className="p-3">Actions</th>}
          </tr>
        </thead>

        <tbody>
          {jobs.map((job) => (
            <tr key={job._id} className="border-t">
              <td className="p-3 font-medium">{job.title}</td>
              <td className="p-3">{job.location}</td>
              <td className="p-3">
                {job.employeeId?.name || "Unassigned"}
              </td>
              <td className="p-3">
                ₹{Number(job.amount).toLocaleString("en-IN")}
              </td>

              <td className="p-3">
                {showActions ? (
                  <select
                    value={job.status}
                    onChange={(e) =>
                      onStatusChange(job._id, e.target.value)
                    }
                    className="border rounded-lg px-2 py-1 bg-white text-xs"
                  >
                    {jobStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full text-xs">
                    {job.status}
                  </span>
                )}
              </td>

              {showActions && (
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onEdit(job)}
                      title="Edit job"
                      className="p-2 rounded-lg text-blue-600 hover:bg-blue-50"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      onClick={() => onDelete(job)}
                      title="Delete job"
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {jobs.length === 0 && (
        <p className="p-4 text-slate-500">No jobs found.</p>
      )}
    </div>
  );
}
