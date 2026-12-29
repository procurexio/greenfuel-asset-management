// src/components/FormFields.jsx
import SearchSelect from "@/components/SearchSelect";
import { Field } from "@/components/ui";

/** Draws a list of field descriptions. onChange(name, value). */
export default function FormFields({ fields, values, onChange }) {
  return fields.map(({ name, options, ...field }) =>
    options?.length > 2 ? (
      <SearchSelect key={name} {...field} options={options} value={values[name] ?? ""} onChange={(value) => onChange(name, value)} />
    ) : options ? (
      <Field key={name} as="select" {...field} value={values[name]} onChange={(e) => onChange(name, e.target.value)}>
        <option value="">Not recorded</option>
        {options.map((o) => <option key={o} value={o}>{o === "YES" ? "Yes" : o === "NO" ? "No" : o}</option>)}
      </Field>
    ) : (
      <Field key={name} maxLength={255} {...field} value={values[name]} onChange={(e) => onChange(name, e.target.value)} />
    )
  );
}
