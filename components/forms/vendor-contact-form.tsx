"use client"

import { Button } from "@/components/ui/button"
import { DeleteConfirmButton } from "@/components/ui/delete-confirm-button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { ActiveStatusField } from "@/components/forms/active-status-field"
import { TextField } from "@/components/ui/text-field"
import { fieldError } from "@/lib/form-field"
import { contactNameSchema, phoneNumberSchema } from "@/lib/schemas/contact"
import { zodOnChange } from "@/lib/zod-form"
import { useCreateVendorContact, useDeleteVendorContact, useUpdateVendorContact } from "@/hooks/use-vendors"
import { IconPencil, IconPlus, IconTrash } from "@tabler/icons-react"
import { useForm } from "@tanstack/react-form"
import { useState } from "react"
import { toast } from "sonner"

export default function VendorContactForm({
    id,
    mode,
    contactName,
    phoneNumber,
    email,
    isActive,
    vendorId,
    locationId,
    hideEdit = false,
    hideDelete = false,
}: {
    id?: string
    mode: "edit" | "create",
    contactName: string | undefined,
    phoneNumber: string | undefined,
    email: string | undefined,
    isActive: boolean | undefined
    vendorId: string,
    locationId: string
    /** Hide the edit button (the role may only delete). */
    hideEdit?: boolean
    /** Hide the delete button (the role may only edit). */
    hideDelete?: boolean
}) {
    const [ open, setOpen ] = useState(false)
    const [ deleteOpen, setDeleteOpen ] = useState(false)

    const createVendorContact = useCreateVendorContact(vendorId)
    const updateVendorContact = useUpdateVendorContact(vendorId)
    const deleteVendorContact = useDeleteVendorContact(vendorId)

    const form = useForm({
        defaultValues: {
            contactName: contactName ?? "",
            phoneNumber: phoneNumber ?? "",
            email: email ?? "",
            isActive: isActive ?? true,
        },
        onSubmit: async ({ value }) => {
            if (mode === "create") {
                createVendorContact.mutate({
                    vendorId: vendorId,
                    locationId: locationId,
                    contact: {
                        contactName: value.contactName,
                        phoneNumber: value.phoneNumber,
                        email: value.email,
                    }
                }, {
                    onSuccess: () => {
                        setOpen(false)
                        form.reset()
                    },
                    onError: (error) => {
                        toast.error(error.message)
                    }
                })
            } else {
                updateVendorContact.mutate({
                    vendorId: vendorId,
                    locationId: locationId,
                    contactId: id ?? "",
                    contact: {
                        contactName: value.contactName,
                        phoneNumber: value.phoneNumber,
                        email: value.email,
                        isActive: value.isActive,
                    }
                }, {
                    onSuccess: () => {
                        setOpen(false)
                        form.reset()
                    },
                    onError: (error) => {
                        toast.error(error.message)
                    }
                })
            }
        }
    })

    return (
        <div className="flex flex-row items-center gap-x-2">
            <Dialog open={open} onOpenChange={setOpen}>
                {mode === "edit" && hideEdit ? null : (
                <DialogTrigger asChild>
                    { mode === "edit" ? <Button variant="ghost" size="icon" aria-label={`Edit contact ${contactName ?? ""}`.trim()}><IconPencil /></Button> : <Button variant="outline"><IconPlus /> Contact</Button>}
                </DialogTrigger>
                )}
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{ mode === "edit" ? "Edit contact" : "Add contact"}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        form.handleSubmit()
                    }}>
                        <div>
                            <form.Field
                                name="contactName"
                                validators={{
                                    onChange: zodOnChange(contactNameSchema),
                                }}
                            >
                                {( field ) => (
                                    <div className="my-3">
                                        <TextField
                                            label="Contact name"
                                            required
                                            id={field.name}
                                            name={field.name}
                                            value={field.state.value}
                                            onChange={(e) => field.handleChange(e.target.value)}
                                            error={fieldError(field.state.meta.errors)}
                                        />
                                    </div>
                                )}
                            </form.Field>
                            <form.Field
                                name="phoneNumber"
                                validators={{
                                    onChange: zodOnChange(phoneNumberSchema),
                                }}
                            >
                                {( field ) => (
                                    <div className="my-3">
                                        <TextField
                                            label="Phone number"
                                            required
                                            id={field.name}
                                            name={field.name}
                                            value={field.state.value}
                                            onChange={(e) => field.handleChange(e.target.value)}
                                            error={fieldError(field.state.meta.errors)}
                                        />
                                    </div>
                                )}
                            </form.Field>
                            <form.Field
                                name="email"
                            >
                                {( field ) => (
                                    <div className="my-3">
                                        <TextField
                                            label="Email"
                                            id={field.name}
                                            name={field.name}
                                            value={field.state.value}
                                            onChange={(e) => field.handleChange(e.target.value)}
                                            error={fieldError(field.state.meta.errors)}
                                        />
                                    </div>
                                )}
                            </form.Field>
                            { mode === "edit" ? <form.Field
                                name="isActive"
                            >
                                {( field ) => (
                                    <div className="my-3">
                                        <ActiveStatusField
                                            id={field.name}
                                            value={field.state.value === true}
                                            onChange={(checked) => field.handleChange(checked)}
                                            description="Inactive contacts stay in history but are hidden from new selections."
                                        />
                                    </div>
                                )}
                            </form.Field> : null}
                        </div>
                        <DialogFooter>
                            <Button type="submit" disabled={ mode === "create" ? createVendorContact.isPending : false || mode === "edit" ? updateVendorContact.isPending : false}>{ mode === "edit" ? (updateVendorContact.isPending ? "Updating..." : "Save Changes") : (createVendorContact.isPending ? "Creating..." : "Create")}</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {
                mode === "create" || hideDelete ? <></>
                :
                <Dialog open={deleteOpen} onOpenChange={(next) => { if (deleteVendorContact.isPending) return; setDeleteOpen(next) }}>
                    <DialogTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label={`Delete contact ${contactName ?? ""}`.trim()}><IconTrash className="text-[var(--mli-on-error-container)] hover:bg-[var(--mli-error-container)]" /></Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Delete contact</DialogTitle>
                            <DialogDescription>
                                Delete contact {contactName}? This cannot be undone.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <DeleteConfirmButton
                                isPending={deleteVendorContact.isPending}
                                onClick={() => {
                                    deleteVendorContact.mutate({ vendorId: vendorId, locationId: locationId, contactId: id ?? "" }, {
                                        onSuccess: () => {
                                            setDeleteOpen(false)
                                        },
                                        onError: (error) => {
                                            toast.error(error.message)
                                        }
                                    })
                                }}
                            />
                            <DialogClose asChild>
                                <Button variant="outline" disabled={deleteVendorContact.isPending}>Cancel</Button>
                            </DialogClose>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            }
        </div>
    )
}