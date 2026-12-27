import React from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { type SimpleTag, TagColors, useCreateTag, useDeleteTag, useUpdateTag } from "@/api/generated/endpoints.ts";
import { isFormError } from "@/api/form.ts";
import { TagColorPicker } from "@/components/tag-color-picker.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Form, Input } from "@/components/ui/form.tsx";
import { Label } from "@/components/ui/label.tsx";
import { ErrorMessage } from "@/components/ui/text.tsx";

/**
 * The properties for {@link TagEditor}
 */
export type TagEditorProps = {
    /** The tag to edit; without it the editor creates a new one */
    tag?: SimpleTag;
    /** Called once the editor is done: saved, deleted or cancelled */
    onClose: () => void;
};

/**
 * The inline editor for a tag's name and colour, which also deletes an existing tag after a confirm
 */
export function TagEditor(props: TagEditorProps) {
    const [t] = useTranslation("tag");
    const [tg] = useTranslation();
    const createTag = useCreateTag();
    const updateTag = useUpdateTag();
    const deleteTag = useDeleteTag();

    const [name, setName] = React.useState(props.tag?.name ?? "");
    const [color, setColor] = React.useState<TagColors>(props.tag?.color ?? TagColors.Blue);
    const [error, setError] = React.useState<string>();
    const [confirmDelete, setConfirmDelete] = React.useState(false);
    const id = React.useId();

    return (
        <Form
            className={"border-border flex flex-col gap-4 space-y-0 p-4 [li>&]:not-first:border-t"}
            onSubmit={async () => {
                if (name.trim() === "") return setError(t("error.name-required"));
                if (name.length > 255) return setError(t("error.too-long"));

                const data = { name, color };
                const res = props.tag
                    ? await updateTag.mutateAsync({ tagUuid: props.tag.uuid, data })
                    : await createTag.mutateAsync({ data });
                if (isFormError(res)) {
                    if (res.error.name_already_exists) setError(t("error.name-already-exists"));
                    return;
                }
                toast.success(t(props.tag ? "toast.updated-success" : "toast.created-success"));
                props.onClose();
            }}
        >
            <div className={"flex flex-col gap-2"} onKeyDown={(e) => e.key === "Escape" && props.onClose()}>
                <Label htmlFor={`${id}-name`} className={"text-muted-foreground px-1 text-[13px]"}>
                    {tg("label.name")}
                </Label>
                <Input
                    id={`${id}-name`}
                    autoFocus
                    value={name}
                    aria-invalid={error !== undefined}
                    onChange={(e) => {
                        setName(e.target.value);
                        setError(undefined);
                    }}
                    className={"h-11"}
                />
                {error && <ErrorMessage>{error}</ErrorMessage>}
            </div>
            <TagColorPicker value={color} onChange={setColor} />
            <div className={"flex flex-wrap items-center gap-2"}>
                <Button type={"submit"} className={"h-9 px-4"}>
                    {tg("button.save")}
                </Button>
                <Button type={"button"} variant={"ghost"} className={"h-9 px-4"} onClick={props.onClose}>
                    {tg("button.cancel")}
                </Button>
                {props.tag && (
                    <div className={"ml-auto flex gap-2"}>
                        {confirmDelete ? (
                            <>
                                <Button
                                    type={"button"}
                                    variant={"destructive"}
                                    className={"h-9 px-4"}
                                    onClick={async () => {
                                        await deleteTag.mutateAsync({ tagUuid: props.tag!.uuid });
                                        toast.success(t("toast.deleted-success"));
                                        props.onClose();
                                    }}
                                >
                                    {tg("button.delete-confirm")}
                                </Button>
                                <Button
                                    type={"button"}
                                    variant={"ghost"}
                                    className={"h-9 px-4"}
                                    onClick={() => setConfirmDelete(false)}
                                >
                                    {t("button.keep")}
                                </Button>
                            </>
                        ) : (
                            <Button
                                type={"button"}
                                variant={"destructive"}
                                className={"h-9 px-4"}
                                onClick={() => setConfirmDelete(true)}
                            >
                                {tg("button.delete")}
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </Form>
    );
}
