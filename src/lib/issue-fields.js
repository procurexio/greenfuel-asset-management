// src/lib/issue-fields.js
// One description of the issue form, used to create, view and edit an issue.

export const DEPARTMENTS = [
  "IT", "HR", "Finance", "Operations", "Sales", "Admin", "Application Engineering", "Production", "Quality",
  "Store", "Service", "Vendor Development", "Security", "Research & Development", "Project", "Purchase", "Maintenance",
];
const DIVISIONS = ["CNG", "BATTERY", "CORPORATE", "GUJARAT"];
const yesNo = (name, label) => ({ name, label, options: ["YES", "NO"] });

export const EMPLOYEE_FIELDS = [
  { name: "employee_name", label: "Employee name", required: true },
  { name: "emp_code", label: "Employee code", required: true },
  { name: "department", label: "Department", options: DEPARTMENTS, allowCustom: true, placeholder: "Select or type" },
  { name: "division", label: "Division", options: DIVISIONS },
  { name: "designation", label: "Designation" },
  { name: "location", label: "Location" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "email", label: "Email", type: "email" },
];

export const SYSTEM_FIELDS = [
  { name: "hostname", label: "Hostname", placeholder: "GF-LAP-023" },
  { name: "ip_address", label: "IP address" },
  { name: "os_software", label: "Operating system / software", placeholder: "Windows 11, MS Office 2021" },
  { name: "os_name", label: "Operating system name", placeholder: "Windows" },
  { name: "os_version", label: "OS version", placeholder: "11 Pro" },
  { name: "office_version", label: "Microsoft Office version", placeholder: "Office 2021" },
  { name: "antivirus", label: "Antivirus", placeholder: "Sophos" },
  { name: "rmm_agent", label: "RMM agent", placeholder: "Kaseya / Intune" },
  { name: "physical_condition", label: "Physical condition", placeholder: "Good" },
];

export const CHECKLIST_FIELDS = [
  yesNo("windows_update", "Windows Update"),
  yesNo("local_admin_removed", "Local admin removed"),
  yesNo("printer_configured", "Printer configured"),
  yesNo("sap", "SAP"),
  yesNo("backup_configured", "Backup configured"),
  yesNo("zip_7", "7-Zip"),
  yesNo("chrome", "Chrome"),
  yesNo("onedrive", "OneDrive"),
  yesNo("laptop_bag", "Laptop bag"),
];

export const CHECKLIST_DEFAULTS = Object.fromEntries(
  CHECKLIST_FIELDS.map(({ name }) => [name, ["sap", "backup_configured"].includes(name) ? "NO" : "YES"])
);
