"use client";

import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { useCallback, useEffect, useRef } from "react";
import { uploadWritingAsset } from "@/lib/actions/writings";

interface RichTextEditorProps {
  content: string;
  onChange: (html: string) => void;
  placeholder?: string;
  editable?: boolean;
  className?: string;
  "aria-label"?: string;
}

function ToolbarButton({
  onClick,
  active,
  disabled,
  label,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={[
        "h-8 min-w-8 px-2 text-xs font-medium tracking-wide",
        "border border-charcoal/15 transition-colors duration-200",
        "cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed",
        active
          ? "bg-charcoal text-alabaster"
          : "bg-transparent text-charcoal hover:bg-taupe",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function EditorToolbar({
  editor,
  onImageUpload,
}: {
  editor: Editor;
  onImageUpload: () => void;
}) {
  const addLink = useCallback(() => {
    const previous = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link URL", previous ?? "https://");
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }, [editor]);

  const addCitation = useCallback(() => {
    const title = window.prompt("Reference title");
    if (!title?.trim()) return;
    const url = window.prompt("Reference URL (optional)", "https://") ?? "";
    const citationHtml = url.trim()
      ? `<blockquote><p><strong>${title.trim()}</strong> — <a href="${url.trim()}" target="_blank" rel="noopener noreferrer">${url.trim()}</a></p></blockquote>`
      : `<blockquote><p><strong>${title.trim()}</strong></p></blockquote>`;
    editor.chain().focus().insertContent(citationHtml).run();
  }, [editor]);

  return (
    <div className="flex flex-wrap gap-1 border-b border-charcoal/15 p-2 bg-taupe/40">
      <ToolbarButton
        label="Bold"
        active={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        B
      </ToolbarButton>
      <ToolbarButton
        label="Italic"
        active={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        I
      </ToolbarButton>
      <ToolbarButton
        label="Heading 2"
        active={editor.isActive("heading", { level: 2 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      >
        H2
      </ToolbarButton>
      <ToolbarButton
        label="Heading 3"
        active={editor.isActive("heading", { level: 3 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
      >
        H3
      </ToolbarButton>
      <ToolbarButton
        label="Bullet list"
        active={editor.isActive("bulletList")}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        • List
      </ToolbarButton>
      <ToolbarButton
        label="Numbered list"
        active={editor.isActive("orderedList")}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        1. List
      </ToolbarButton>
      <ToolbarButton
        label="Blockquote"
        active={editor.isActive("blockquote")}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      >
        Quote
      </ToolbarButton>
      <ToolbarButton label="Link" active={editor.isActive("link")} onClick={addLink}>
        Link
      </ToolbarButton>
      <ToolbarButton label="Insert image" onClick={onImageUpload}>
        Image
      </ToolbarButton>
      <ToolbarButton label="Add citation" onClick={addCitation}>
        Cite
      </ToolbarButton>
    </div>
  );
}

export function RichTextEditor({
  content,
  onChange,
  placeholder = "Begin your Detail Paper…",
  editable = true,
  className = "",
  "aria-label": ariaLabel,
}: RichTextEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastExternalContent = useRef(content);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "text-teal underline",
          rel: "noopener noreferrer",
          target: "_blank",
        },
      }),
      Image.configure({
        HTMLAttributes: {
          class: "max-w-full h-auto my-4",
        },
      }),
      Placeholder.configure({ placeholder }),
    ],
    content,
    editable,
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
    editorProps: {
      attributes: {
        class:
          "prose-editor min-h-[280px] max-w-none px-4 py-3 text-base text-charcoal leading-relaxed focus:outline-none",
        "aria-label": ariaLabel ?? "Rich text editor",
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (content !== lastExternalContent.current && content !== editor.getHTML()) {
      editor.commands.setContent(content, { emitUpdate: false });
      lastExternalContent.current = content;
    }
  }, [content, editor]);

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(editable);
  }, [editable, editor]);

  const handleImageUpload = useCallback(async () => {
    fileInputRef.current?.click();
  }, []);

  const onFileSelected = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file || !editor) return;

      const fd = new FormData();
      fd.set("file", file);
      const result = await uploadWritingAsset(fd);
      if (result.error || !result.data) {
        window.alert(result.error ?? "Upload failed.");
        return;
      }
      editor.chain().focus().setImage({ src: result.data.url }).run();
    },
    [editor]
  );

  if (!editor) {
    return (
      <div className={`border border-charcoal/15 min-h-[320px] bg-alabaster ${className}`}>
        <div className="p-4 text-sm text-warm-grey">Loading editor…</div>
      </div>
    );
  }

  return (
    <div className={`border border-charcoal/15 bg-alabaster ${className}`}>
      {editable && <EditorToolbar editor={editor} onImageUpload={handleImageUpload} />}
      <EditorContent editor={editor} />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        className="hidden"
        onChange={onFileSelected}
      />
    </div>
  );
}
