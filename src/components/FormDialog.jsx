// src/components/FormDialog.jsx
"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { usePathname } from "next/navigation";
import AssetForm from "@/components/forms/AssetForm";
import GarbageForm from "@/components/forms/GarbageForm";
import IssueForm from "@/components/forms/IssueForm";
import SoftwareForm from "@/components/forms/SoftwareForm";
import TransferForm from "@/components/forms/TransferForm";
import Modal from "@/components/Modal";
import { useSession } from "@/components/SessionProvider";
import { Button } from "@/components/ui";
import { canOpen } from "@/lib/access";

/** Pages that open as a popup. Their address still works on its own and shows the same form. */
const FORMS = {
  "/dashboard/assets/new": ["Register asset", AssetForm],
  "/dashboard/issues/new": ["Issue asset", IssueForm],
  "/dashboard/transfer/new": ["Transfer asset", TransferForm],
  "/dashboard/software/new": ["Register software", SoftwareForm],
  "/dashboard/garbage": ["Mark asset as garbage", GarbageForm],
};

const FormDialogContext = createContext(null);

/** const formLink = useFormDialog(); <Link href={href} {...formLink(href)}> */
export const useFormDialog = () => useContext(FormDialogContext);

export default function FormDialogProvider({ children }) {
  const pathname = usePathname();
  const { user, can } = useSession();
  const [opened, setOpened] = useState(null);
  const close = useCallback(() => setOpened(null), []);

  const formLink = (href, onNavigate) => ({
    onClick: (e) => {
      const [path, query] = href.split("?");
      const newTab = e.ctrlKey || e.metaKey || e.shiftKey;
      if (newTab) return;
      if (FORMS[path] && path !== pathname && canOpen(can, path)) {
        e.preventDefault();
        setOpened({ path, preset: new URLSearchParams(query).get("asset") ?? "" });
      }
      onNavigate?.();
    },
  });

  const [title, Form] = (opened && FORMS[opened.path]) ?? [];
  const allowed = opened && user && canOpen(can, opened.path);

  return (
    <FormDialogContext.Provider value={formLink}>
      {children}
      <Modal open={Boolean(allowed)} onClose={close} title={title} size="max-w-4xl" form>
        {allowed && <Form preset={opened.preset} onDone={close} onCancel={close} />}
      </Modal>
    </FormDialogContext.Provider>
  );
}

/** A button that opens a form popup, shown only to people who may use it. */
export function FormButton({ href, ...props }) {
  const formLink = useFormDialog();
  const { can } = useSession();
  if (!canOpen(can, href.split("?")[0])) return null;
  return <Button href={href} {...formLink(href)} {...props} />;
}
