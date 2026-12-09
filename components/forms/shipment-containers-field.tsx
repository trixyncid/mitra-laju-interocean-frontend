"use client";

import { IconPlus, IconTrash } from "@tabler/icons-react";

import type { ContainerLookup } from "@/app/dashboard/containers/columns";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field";
import { FormLabel } from "@/components/ui/form-label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import { useContainerLookups } from "@/hooks/use-container-lookups";
import type { ShipmentOperationalContainer } from "@/lib/types/entity-details";

/** One container while it is being edited; `id` is set for saved containers. */
export type ContainerLineDraft = {
  key: string;
  id?: string;
  containerNumber: string;
  sealNumber: string;
  containerSizeId: string;
  containerTypeId: string;
};

let draftKey = 0;
const nextKey = () => `container-${++draftKey}`;

export function emptyContainerLine(): ContainerLineDraft {
  return {
    key: nextKey(),
    containerNumber: "",
    sealNumber: "",
    containerSizeId: "",
    containerTypeId: "",
  };
}

/** Saved containers → editable drafts. */
export function toContainerLineDrafts(
  containers: ShipmentOperationalContainer[] | undefined,
): ContainerLineDraft[] {
  return (containers ?? []).map((container) => ({
    key: nextKey(),
    id: container.id,
    containerNumber: container.containerNumber ?? "",
    sealNumber: container.sealNumber ?? "",
    containerSizeId: container.containerSizeId ?? "",
    containerTypeId: container.containerTypeId ?? "",
  }));
}

/** Drafts → the API payload; new lines left completely blank are dropped. */
export function toContainerLinePayload(lines: ContainerLineDraft[]) {
  return lines
    .filter(
      (line) =>
        line.id ||
        line.containerNumber.trim() ||
        line.sealNumber.trim() ||
        line.containerSizeId ||
        line.containerTypeId,
    )
    .map((line) => ({
      id: line.id,
      containerNumber: line.containerNumber.trim() || null,
      sealNumber: line.sealNumber.trim() || null,
      containerSizeId: line.containerSizeId || null,
      containerTypeId: line.containerTypeId || null,
    }));
}

/** Active lookups, plus inactive ones already picked on a line. */
function optionsFor(items: ContainerLookup[], picked: string[]) {
  return items.filter(
    (item) => item.isActive || (item.id && picked.includes(item.id)),
  );
}

function LookupSelect({
  id,
  label,
  value,
  onChange,
  options,
  loading,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: ContainerLookup[];
  loading: boolean;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id} className="cursor-default">
        {label}
      </FieldLabel>
      <FieldContent>
        <Select
          value={value || undefined}
          onValueChange={onChange}
          disabled={loading}
        >
          <SelectTrigger id={id} className="w-full">
            <SelectValue
              placeholder={
                loading ? "Loading..." : `Select ${label.toLowerCase()}`
              }
            />
          </SelectTrigger>
          <SelectContent>
            {options.map((item) => (
              <SelectItem key={item.id} value={item.id ?? ""}>
                {item.isActive ? item.name : `${item.name} (inactive)`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FieldContent>
    </Field>
  );
}

/** The containers on a shipment: number, seal, size and type per container. */
export function ShipmentContainersField({
  value,
  onChange,
  enabled,
}: {
  value: ContainerLineDraft[];
  onChange: (lines: ContainerLineDraft[]) => void;
  /** Load sizes and types only while the form is open. */
  enabled: boolean;
}) {
  const lookupParams = { page: 1, pageSize: 100, status: "all" } as const;
  const { data: sizesData, isLoading: sizesLoading } = useContainerLookups(
    "size",
    lookupParams,
    enabled,
  );
  const { data: typesData, isLoading: typesLoading } = useContainerLookups(
    "type",
    lookupParams,
    enabled,
  );
  const sizeOptions = optionsFor(
    sizesData?.items ?? [],
    value.map((line) => line.containerSizeId),
  );
  const typeOptions = optionsFor(
    typesData?.items ?? [],
    value.map((line) => line.containerTypeId),
  );

  const update = (key: string, patch: Partial<ContainerLineDraft>) =>
    onChange(
      value.map((line) => (line.key === key ? { ...line, ...patch } : line)),
    );

  return (
    <div className="space-y-2.5">
      <div>
        <FormLabel>Containers</FormLabel>
        <FieldDescription>
          Add each container on this shipment. Every field is optional.
        </FieldDescription>
      </div>

      {value.length > 0 ? (
        <ul className="space-y-2">
          {value.map((line, index) => (
            <li
              key={line.key}
              className="grid gap-3 rounded-xl bg-muted/50 p-3 sm:grid-cols-[repeat(4,minmax(0,1fr))_auto] sm:items-start"
            >
              <TextField
                label="Container number"
                id={`${line.key}-number`}
                value={line.containerNumber}
                onChange={(e) =>
                  update(line.key, { containerNumber: e.target.value })
                }
              />
              <TextField
                label="Seal number"
                id={`${line.key}-seal`}
                value={line.sealNumber}
                onChange={(e) =>
                  update(line.key, { sealNumber: e.target.value })
                }
              />
              <LookupSelect
                id={`${line.key}-size`}
                label="Size"
                value={line.containerSizeId}
                onChange={(containerSizeId) =>
                  update(line.key, { containerSizeId })
                }
                options={sizeOptions}
                loading={sizesLoading}
              />
              <LookupSelect
                id={`${line.key}-type`}
                label="Type"
                value={line.containerTypeId}
                onChange={(containerTypeId) =>
                  update(line.key, { containerTypeId })
                }
                options={typeOptions}
                loading={typesLoading}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() =>
                  onChange(value.filter((item) => item.key !== line.key))
                }
                aria-label={`Remove container ${line.containerNumber || index + 1}`}
                className="text-muted-foreground hover:bg-[var(--mli-error-container)] hover:text-[var(--mli-on-error-container)] sm:mt-6"
              >
                <IconTrash className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
          No containers yet.
        </p>
      )}

      <Button
        type="button"
        variant="outline"
        onClick={() => onChange([...value, emptyContainerLine()])}
      >
        <IconPlus className="size-4" />
        Add container
      </Button>
    </div>
  );
}
