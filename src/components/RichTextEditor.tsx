import { useState } from 'react';
import CodeOutlinedIcon from '@mui/icons-material/CodeOutlined';
import FormatBoldOutlinedIcon from '@mui/icons-material/FormatBoldOutlined';
import FormatItalicOutlinedIcon from '@mui/icons-material/FormatItalicOutlined';
import FormatListBulletedOutlinedIcon from '@mui/icons-material/FormatListBulletedOutlined';
import FormatListNumberedOutlinedIcon from '@mui/icons-material/FormatListNumberedOutlined';
import FormatQuoteOutlinedIcon from '@mui/icons-material/FormatQuoteOutlined';
import FormatUnderlinedOutlinedIcon from '@mui/icons-material/FormatUnderlinedOutlined';
import LinkOutlinedIcon from '@mui/icons-material/LinkOutlined';
import RedoOutlinedIcon from '@mui/icons-material/RedoOutlined';
import StrikethroughSOutlinedIcon from '@mui/icons-material/StrikethroughSOutlined';
import TitleOutlinedIcon from '@mui/icons-material/TitleOutlined';
import UndoOutlinedIcon from '@mui/icons-material/UndoOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import DOMPurify from 'dompurify';
import { marked } from 'marked';

import { useI18n } from '../i18n';
import { Markdown } from './Markdown';

function looksLikeHtml(value: string) {
  return /<\/?[a-z][\s\S]*>/i.test(value);
}

function toEditorHtml(value: string) {
  const text = value.trim();
  if (!text) return '';
  if (looksLikeHtml(text)) return text;
  return marked.parse(text, { async: false });
}

export function RichText({ text }: { text: string }) {
  if (!text.trim()) return null;
  if (!looksLikeHtml(text)) return <Markdown text={text} />;
  return (
    <Box
      className="prose rich-text"
      dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(text) }}
    />
  );
}

export function RichTextEditor({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useI18n();
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkValue, setLinkValue] = useState('');
  const editor = useEditor({
    immediatelyRender: true,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: false,
        underline: false,
      }),
      Underline,
      Link.configure({ openOnClick: false, autolink: true }),
      Placeholder.configure({ placeholder: label }),
    ],
    content: toEditorHtml(value),
    onUpdate: ({ editor: current }) => onChange(current.getHTML()),
  });

  function openLink() {
    setLinkValue(editor?.getAttributes('link').href ?? '');
    setLinkOpen(true);
  }

  function applyLink() {
    if (!editor) return;
    const href = linkValue.trim();
    if (!href) editor.chain().focus().unsetLink().run();
    else editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
    setLinkOpen(false);
  }

  const marks = [
    editor?.isActive('bold') ? 'bold' : '',
    editor?.isActive('italic') ? 'italic' : '',
    editor?.isActive('underline') ? 'underline' : '',
    editor?.isActive('strike') ? 'strike' : '',
    editor?.isActive('code') ? 'code' : '',
    editor?.isActive('heading', { level: 2 }) ? 'h2' : '',
    editor?.isActive('bulletList') ? 'bullet' : '',
    editor?.isActive('orderedList') ? 'ordered' : '',
    editor?.isActive('blockquote') ? 'quote' : '',
    editor?.isActive('link') ? 'link' : '',
  ].filter(Boolean);

  return (
    <Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1 }}>
        <ToggleButtonGroup size="small" value={marks} aria-label={label}>
          <ToggleButton value="bold" aria-label={t.bold} onClick={() => editor?.chain().focus().toggleBold().run()}>
            <FormatBoldOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="italic" aria-label={t.italic} onClick={() => editor?.chain().focus().toggleItalic().run()}>
            <FormatItalicOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="underline" aria-label={t.underline} onClick={() => editor?.chain().focus().toggleUnderline().run()}>
            <FormatUnderlinedOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="strike" aria-label={t.strike} onClick={() => editor?.chain().focus().toggleStrike().run()}>
            <StrikethroughSOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="code" aria-label={t.inlineCode} onClick={() => editor?.chain().focus().toggleCode().run()}>
            <CodeOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="h2" aria-label={t.heading} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>
            <TitleOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="bullet" aria-label={t.bulletList} onClick={() => editor?.chain().focus().toggleBulletList().run()}>
            <FormatListBulletedOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="ordered" aria-label={t.orderedList} onClick={() => editor?.chain().focus().toggleOrderedList().run()}>
            <FormatListNumberedOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="quote" aria-label={t.quote} onClick={() => editor?.chain().focus().toggleBlockquote().run()}>
            <FormatQuoteOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="link" aria-label={t.link} onClick={openLink}>
            <LinkOutlinedIcon fontSize="small" />
          </ToggleButton>
        </ToggleButtonGroup>
        <ToggleButtonGroup size="small">
          <ToggleButton value="undo" aria-label={t.undo} onClick={() => editor?.chain().focus().undo().run()}>
            <UndoOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="redo" aria-label={t.redo} onClick={() => editor?.chain().focus().redo().run()}>
            <RedoOutlinedIcon fontSize="small" />
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>
      <Box
        sx={{
          border: 1,
          borderColor: 'divider',
          borderRadius: 1,
          '& .tiptap': { minHeight: 280, padding: 2, outline: 'none' },
          '& .tiptap p.is-editor-empty:first-of-type::before': {
            color: 'text.disabled',
            content: 'attr(data-placeholder)',
            float: 'left',
            height: 0,
            pointerEvents: 'none',
          },
        }}
      >
        <EditorContent editor={editor} className="rich-text" />
      </Box>
      <Dialog open={linkOpen} onClose={() => setLinkOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>{t.link}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label={t.linkAddress}
            value={linkValue}
            onChange={(event) => setLinkValue(event.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLinkOpen(false)}>{t.cancel}</Button>
          <Button variant="contained" onClick={applyLink}>
            {t.confirm}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
