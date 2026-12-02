"use client";

import Image from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRef, useState } from "react";
import { IMAGE_ACCEPT, imageValidationError, uploadImage } from "@/lib/uploads";

interface Props {
  initialHtml: string;
  onChange: (html: string) => void;
}

const buttonClass =
  "inline-flex h-8 min-w-8 cursor-pointer items-center justify-center border border-transparent px-2 text-[0.75rem] font-semibold text-ink-soft transition-colors hover:border-rule hover:bg-paper hover:text-rust disabled:cursor-not-allowed disabled:opacity-40";
const activeClass = "border-rule bg-paper text-rust";

function linkHref(input: string): string {
  const value = input.trim();
  if (!value) return "";
  if (/^(https?:\/\/|mailto:)/i.test(value)) return value;
  return `https://${value}`;
}

export default function RichTextEditor({ initialHtml, onChange }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const editorRef = useRef<Editor | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: {
          openOnClick: false,
          autolink: true,
          HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" },
        },
      }),
      Image.configure({
        inline: false,
        allowBase64: false,
        HTMLAttributes: { class: "editor-image" },
      }),
      Placeholder.configure({
        placeholder: "Write the first sentence badly. Fix it later.",
      }),
    ],
    content: initialHtml,
    editorProps: {
      attributes: {
        class: "rich-editor",
        "aria-label": "Essay body",
      },
      handleDrop(view, event) {
        const files = Array.from(event.dataTransfer?.files ?? []).filter((file) =>
          file.type.startsWith("image/"),
        );
        if (files.length === 0) return false;

        event.preventDefault();
        const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
        void insertFiles(files, coords?.pos);
        return true;
      },
      handlePaste(_view, event) {
        const files = Array.from(event.clipboardData?.files ?? []).filter((file) =>
          file.type.startsWith("image/"),
        );
        if (files.length === 0) return false;

        event.preventDefault();
        void insertFiles(files);
        return true;
      },
    },
    onUpdate({ editor: instance }) {
      onChange(instance.getHTML());
    },
  });

  editorRef.current = editor;

  const toolbar = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      if (!instance) {
        return {
          bold: false,
          italic: false,
          strike: false,
          code: false,
          h2: false,
          h3: false,
          bulletList: false,
          orderedList: false,
          blockquote: false,
          codeBlock: false,
          link: false,
          canUndo: false,
          canRedo: false,
        };
      }

      return {
        bold: instance.isActive("bold"),
        italic: instance.isActive("italic"),
        strike: instance.isActive("strike"),
        code: instance.isActive("code"),
        h2: instance.isActive("heading", { level: 2 }),
        h3: instance.isActive("heading", { level: 3 }),
        bulletList: instance.isActive("bulletList"),
        orderedList: instance.isActive("orderedList"),
        blockquote: instance.isActive("blockquote"),
        codeBlock: instance.isActive("codeBlock"),
        link: instance.isActive("link"),
        canUndo: instance.can().undo(),
        canRedo: instance.can().redo(),
      };
    },
  });

  async function insertFiles(files: File[], position?: number) {
    const instance = editorRef.current;
    if (!instance) return;

    for (const file of files) {
      const invalid = imageValidationError(file);
      if (invalid) {
        setError(invalid);
        continue;
      }

      setError(null);
      setUploading(true);
      try {
        const src = await uploadImage(file);
        const image = { type: "image", attrs: { src, alt: file.name } };
        if (position === undefined) {
          instance.chain().focus().setImage(image.attrs).run();
        } else {
          instance.chain().focus().insertContentAt(position, image).run();
        }
      } catch (uploadError) {
        setError(uploadError instanceof Error ? uploadError.message : "Could not upload that image.");
      } finally {
        setUploading(false);
      }
    }
  }

  function pickImage(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length > 0) void insertFiles(files);
  }

  function setLink() {
    if (!editor) return;
    const current = (editor.getAttributes("link").href as string | undefined) ?? "";
    const input = window.prompt("Link URL", current);
    if (input === null) return;

    const href = linkHref(input);
    if (!href) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
  }

  function button(
    label: string,
    active: boolean,
    onClick: () => void,
    options: { title?: string; disabled?: boolean } = {},
  ) {
    return (
      <button
        type="button"
        title={options.title ?? label}
        aria-label={options.title ?? label}
        aria-pressed={active}
        disabled={!editor || options.disabled || uploading}
        onClick={onClick}
        className={`${buttonClass} ${active ? activeClass : ""}`}
      >
        {label}
      </button>
    );
  }

  return (
    <div className="overflow-hidden border border-rule bg-paper-raised">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-rule bg-paper/60 px-2 py-1.5">
        {button("B", toolbar?.bold ?? false, () => editor?.chain().focus().toggleBold().run(), {
          title: "Bold",
        })}
        {button("I", toolbar?.italic ?? false, () => editor?.chain().focus().toggleItalic().run(), {
          title: "Italic",
        })}
        {button("S", toolbar?.strike ?? false, () => editor?.chain().focus().toggleStrike().run(), {
          title: "Strikethrough",
        })}
        {button("</>", toolbar?.code ?? false, () => editor?.chain().focus().toggleCode().run(), {
          title: "Inline code",
        })}
        <span className="mx-1 h-5 w-px bg-rule" aria-hidden="true" />
        {button("H2", toolbar?.h2 ?? false, () => editor?.chain().focus().toggleHeading({ level: 2 }).run(), {
          title: "Heading 2",
        })}
        {button("H3", toolbar?.h3 ?? false, () => editor?.chain().focus().toggleHeading({ level: 3 }).run(), {
          title: "Heading 3",
        })}
        <span className="mx-1 h-5 w-px bg-rule" aria-hidden="true" />
        {button("• List", toolbar?.bulletList ?? false, () => editor?.chain().focus().toggleBulletList().run(), {
          title: "Bullet list",
        })}
        {button("1. List", toolbar?.orderedList ?? false, () => editor?.chain().focus().toggleOrderedList().run(), {
          title: "Numbered list",
        })}
        {button("❝", toolbar?.blockquote ?? false, () => editor?.chain().focus().toggleBlockquote().run(), {
          title: "Quote",
        })}
        {button("{ }", toolbar?.codeBlock ?? false, () => editor?.chain().focus().toggleCodeBlock().run(), {
          title: "Code block",
        })}
        {button("—", false, () => editor?.chain().focus().setHorizontalRule().run(), {
          title: "Divider",
        })}
        <span className="mx-1 h-5 w-px bg-rule" aria-hidden="true" />
        {button("Link", toolbar?.link ?? false, setLink, { title: "Add or remove a link" })}
        {button(uploading ? "Uploading…" : "Image", false, () => fileInput.current?.click(), {
          title: "Upload an image",
          disabled: uploading,
        })}
        <span className="mx-1 h-5 w-px bg-rule" aria-hidden="true" />
        {button("↶", false, () => editor?.chain().focus().undo().run(), {
          title: "Undo",
          disabled: !toolbar?.canUndo,
        })}
        {button("↷", false, () => editor?.chain().focus().redo().run(), {
          title: "Redo",
          disabled: !toolbar?.canRedo,
        })}
      </div>

      <EditorContent editor={editor} className="min-h-[26rem]" />

      <input
        ref={fileInput}
        type="file"
        accept={IMAGE_ACCEPT}
        multiple
        hidden
        onChange={pickImage}
      />

      <div className="border-t border-rule px-4 py-2 text-xs leading-relaxed text-muted">
        {error ? (
          <span role="alert" className="text-rust-deep">
            {error}
          </span>
        ) : (
          "Drag, paste, or use Image to add a JPEG, PNG, WebP, AVIF, or GIF (5 MB max)."
        )}
      </div>
    </div>
  );
}
