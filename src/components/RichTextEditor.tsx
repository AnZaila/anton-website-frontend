import { useRef, useState, type MouseEvent } from 'react';
import CodeOutlinedIcon from '@mui/icons-material/CodeOutlined';
import DataObjectOutlinedIcon from '@mui/icons-material/DataObjectOutlined';
import FormatAlignCenterOutlinedIcon from '@mui/icons-material/FormatAlignCenterOutlined';
import FormatAlignLeftOutlinedIcon from '@mui/icons-material/FormatAlignLeftOutlined';
import FormatAlignRightOutlinedIcon from '@mui/icons-material/FormatAlignRightOutlined';
import FormatBoldOutlinedIcon from '@mui/icons-material/FormatBoldOutlined';
import FormatClearOutlinedIcon from '@mui/icons-material/FormatClearOutlined';
import FormatItalicOutlinedIcon from '@mui/icons-material/FormatItalicOutlined';
import FormatListBulletedOutlinedIcon from '@mui/icons-material/FormatListBulletedOutlined';
import FormatListNumberedOutlinedIcon from '@mui/icons-material/FormatListNumberedOutlined';
import FormatQuoteOutlinedIcon from '@mui/icons-material/FormatQuoteOutlined';
import FormatUnderlinedOutlinedIcon from '@mui/icons-material/FormatUnderlinedOutlined';
import HighlightOutlinedIcon from '@mui/icons-material/HighlightOutlined';
import HorizontalRuleOutlinedIcon from '@mui/icons-material/HorizontalRuleOutlined';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import LinkOutlinedIcon from '@mui/icons-material/LinkOutlined';
import RedoOutlinedIcon from '@mui/icons-material/RedoOutlined';
import StrikethroughSOutlinedIcon from '@mui/icons-material/StrikethroughSOutlined';
import UndoOutlinedIcon from '@mui/icons-material/UndoOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import ListSubheader from '@mui/material/ListSubheader';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';

import { errorText, uploadImage } from '../api/client';
import { useI18n } from '../i18n';
import { openLightboxFromContainer } from '../store/lightbox';
import { CodeBlock, codeLanguages, highlightCodeBlocks } from '../utils/codeHighlight';
import { looksLikeHtml, normalizeHref, sanitizeRichHtml, toEditorHtml } from '../utils/richText';
import { addImageWatermark } from '../utils/watermarkImage';
import { Markdown } from './Markdown';

export function RichText({ text }: { text: string }) {
  if (!text.trim()) return null;
  if (!looksLikeHtml(text)) return <Markdown text={text} />;
  return (
    <Box
      className="prose rich-text"
      onClick={(event) => {
        const target = event.target;
        if (target instanceof HTMLImageElement && !target.closest('a')) {
          openLightboxFromContainer(event.currentTarget, target);
        }
      }}
      dangerouslySetInnerHTML={{ __html: highlightCodeBlocks(sanitizeRichHtml(text)) }}
    />
  );
}

export function RichTextEditor({
  label,
  value,
  onChange,
  watermarkText,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  watermarkText?: string;
}) {
  const { locale, t } = useI18n();
  const isEn = locale === 'en';
  const selection = useRef<{ from: number; to: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkValue, setLinkValue] = useState('');
  const [imageOpen, setImageOpen] = useState(false);
  const [imageValue, setImageValue] = useState('');
  const [imageError, setImageError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [applyWatermark, setApplyWatermark] = useState(true);
  const [codeAnchor, setCodeAnchor] = useState<HTMLElement | null>(null);
  const editor = useEditor({
    immediatelyRender: true,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: false,
        underline: false,
        codeBlock: false,
      }),
      CodeBlock,
      Underline,
      Highlight,
      TextAlign.configure({ types: ['heading', 'paragraph', 'image'], alignments: ['left', 'center', 'right'] }),
      Image,
      Link.configure({ openOnClick: false, autolink: true }),
      Placeholder.configure({ placeholder: label }),
    ],
    content: toEditorHtml(value),
    onUpdate: ({ editor: current }) => onChange(current.getHTML()),
  });

  function rememberSelection() {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    selection.current = { from, to };
  }

  function restoreSelection() {
    if (!editor || !selection.current) return;
    editor.commands.setTextSelection(selection.current);
  }

  function openLink() {
    rememberSelection();
    setLinkValue(editor?.getAttributes('link').href ?? '');
    setLinkOpen(true);
  }

  function applyLink() {
    if (!editor) return;
    restoreSelection();
    const href = normalizeHref(linkValue);
    const { from, to } = editor.state.selection;
    const chain = editor.chain().focus();
    if (!href) chain.extendMarkRange('link').unsetLink().run();
    else if (from === to && !editor.isActive('link')) {
      chain.insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run();
    } else chain.extendMarkRange('link').setLink({ href }).run();
    setLinkOpen(false);
  }

  function openImage() {
    rememberSelection();
    setImageValue('');
    setImageError(null);
    setImageOpen(true);
  }

  function placeImage(src: string, alt?: string) {
    if (!editor) return;
    restoreSelection();
    editor.chain().focus().insertContent({ type: 'image', attrs: { src, alt } }).run();
    const before = editor.state.selection.from - 1;
    if (before >= 0 && editor.state.doc.nodeAt(before)?.type.name === 'image') {
      editor.commands.setNodeSelection(before);
    }
  }

  function applyImage() {
    const src = normalizeHref(imageValue);
    if (!src) return;
    placeImage(src);
    setImageOpen(false);
  }

  function applyCodeLanguage(language: string) {
    if (!editor) return;
    const chain = editor.chain().focus();
    if (editor.isActive('codeBlock')) chain.updateAttributes('codeBlock', { language }).run();
    else chain.setCodeBlock({ language }).run();
    setCodeAnchor(null);
  }

  function openCodeMenu(event: MouseEvent<HTMLElement>) {
    setCodeAnchor(event.currentTarget);
  }

  async function uploadPicked(files: File[]) {
    if (!files.length || !editor) return;
    setUploading(true);
    setImageError(null);
    restoreSelection();
    const failed: string[] = [];
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      setUploadProgress(t.uploadingProgress(index + 1, files.length));
      try {
        const ready =
          watermarkText && applyWatermark
            ? await addImageWatermark(file, watermarkText)
            : file;
        const src = await uploadImage(ready);
        editor.chain().focus().insertContent({ type: 'image', attrs: { src, alt: file.name } }).run();
      } catch (err) {
        failed.push(file.name);
        if (files.length === 1) setImageError(errorText(err));
      }
    }
    setUploading(false);
    setUploadProgress(null);
    if (failed.length === 0) setImageOpen(false);
    else if (files.length > 1) setImageError(t.uploadFailed(failed.join('、')));
  }

  const align = editor?.isActive({ textAlign: 'center' })
    ? 'center'
    : editor?.isActive({ textAlign: 'right' })
      ? 'right'
      : 'left';
  const marks = [
    editor?.isActive('bold') ? 'bold' : '',
    editor?.isActive('italic') ? 'italic' : '',
    editor?.isActive('underline') ? 'underline' : '',
    editor?.isActive('strike') ? 'strike' : '',
    editor?.isActive('highlight') ? 'highlight' : '',
    editor?.isActive('code') ? 'code' : '',
  ].filter(Boolean);
  const blocks = [
    editor?.isActive('heading', { level: 2 }) ? 'h2' : '',
    editor?.isActive('heading', { level: 3 }) ? 'h3' : '',
    editor?.isActive('bulletList') ? 'bullet' : '',
    editor?.isActive('orderedList') ? 'ordered' : '',
    editor?.isActive('blockquote') ? 'quote' : '',
    editor?.isActive('codeBlock') ? 'codeBlock' : '',
    editor?.isActive('link') ? 'link' : '',
  ].filter(Boolean);

  return (
    <Box>
      <Box
        onMouseDown={(event) => event.preventDefault()}
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center', mb: 1 }}
      >
        <ToggleButtonGroup size="small">
          <ToggleButton value="undo" aria-label={t.undo} disabled={!editor?.can().undo()} onClick={() => editor?.chain().focus().undo().run()}>
            <UndoOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="redo" aria-label={t.redo} disabled={!editor?.can().redo()} onClick={() => editor?.chain().focus().redo().run()}>
            <RedoOutlinedIcon fontSize="small" />
          </ToggleButton>
        </ToggleButtonGroup>
        <BarDivider />
        <ToggleButtonGroup size="small" value={blocks}>
          <ToggleButton value="h2" aria-label={t.heading2} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>
            H2
          </ToggleButton>
          <ToggleButton value="h3" aria-label={t.heading3} onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}>
            H3
          </ToggleButton>
        </ToggleButtonGroup>
        <ToggleButtonGroup size="small" value={marks}>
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
          <ToggleButton value="highlight" aria-label={t.highlight} onClick={() => editor?.chain().focus().toggleHighlight().run()}>
            <HighlightOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="code" aria-label={t.inlineCode} onClick={() => editor?.chain().focus().toggleCode().run()}>
            <CodeOutlinedIcon fontSize="small" />
          </ToggleButton>
        </ToggleButtonGroup>
        <BarDivider />
        <ToggleButtonGroup size="small" exclusive value={align}>
          <ToggleButton value="left" aria-label={t.alignLeft} onClick={() => editor?.chain().focus().setTextAlign('left').run()}>
            <FormatAlignLeftOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="center" aria-label={t.alignCenter} onClick={() => editor?.chain().focus().setTextAlign('center').run()}>
            <FormatAlignCenterOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="right" aria-label={t.alignRight} onClick={() => editor?.chain().focus().setTextAlign('right').run()}>
            <FormatAlignRightOutlinedIcon fontSize="small" />
          </ToggleButton>
        </ToggleButtonGroup>
        <BarDivider />
        <ToggleButtonGroup size="small" value={blocks}>
          <ToggleButton value="bullet" aria-label={t.bulletList} onClick={() => editor?.chain().focus().toggleBulletList().run()}>
            <FormatListBulletedOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="ordered" aria-label={t.orderedList} onClick={() => editor?.chain().focus().toggleOrderedList().run()}>
            <FormatListNumberedOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="quote" aria-label={t.quote} onClick={() => editor?.chain().focus().toggleBlockquote().run()}>
            <FormatQuoteOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="codeBlock" aria-label={t.codeBlock} onClick={openCodeMenu}>
            <DataObjectOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="rule" aria-label={t.horizontalRule} onClick={() => editor?.chain().focus().setHorizontalRule().run()}>
            <HorizontalRuleOutlinedIcon fontSize="small" />
          </ToggleButton>
        </ToggleButtonGroup>
        <ToggleButtonGroup size="small" value={blocks}>
          <ToggleButton value="link" aria-label={t.link} onClick={openLink}>
            <LinkOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="image" aria-label={t.image} onClick={openImage}>
            <ImageOutlinedIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value="clear" aria-label={t.clearFormatting} onClick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()}>
            <FormatClearOutlinedIcon fontSize="small" />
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
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                applyLink();
              }
            }}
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
      <Dialog open={imageOpen} onClose={() => setImageOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>{t.image}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label={t.imageAddress}
            value={imageValue}
            onChange={(event) => setImageValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                applyImage();
              }
            }}
            sx={{ mt: 1 }}
          />
          <Box sx={{ mt: 1, color: 'text.secondary', fontSize: 13 }}>{t.uploadMany}</Box>
          {watermarkText ? (
            <FormControlLabel
              sx={{ mt: 1 }}
              control={
                <Switch
                  size="small"
                  checked={applyWatermark}
                  onChange={(_e, checked) => setApplyWatermark(checked)}
                />
              }
              label={
                <Box component="span" sx={{ fontSize: 13, color: 'text.secondary' }}>
                  {isEn ? `Add watermark: ${watermarkText}` : `自动添加水印：${watermarkText}`}
                </Box>
              }
            />
          ) : null}
          {imageError ? <Alert severity="error" sx={{ mt: 2 }}>{imageError}</Alert> : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => fileRef.current?.click()} disabled={uploading}>
            {uploading ? uploadProgress ?? t.uploading : t.uploadImage}
          </Button>
          <Button onClick={() => setImageOpen(false)}>{t.cancel}</Button>
          <Button variant="contained" onClick={applyImage} disabled={!imageValue.trim() || uploading}>
            {t.confirm}
          </Button>
        </DialogActions>
      </Dialog>
      <Menu
        anchorEl={codeAnchor}
        open={Boolean(codeAnchor)}
        onClose={() => setCodeAnchor(null)}
      >
        <ListSubheader>{t.codeLanguage}</ListSubheader>
        {editor?.isActive('codeBlock') ? (
          <MenuItem
            onClick={() => {
              editor.chain().focus().toggleCodeBlock().run();
              setCodeAnchor(null);
            }}
          >
            {t.exitCodeBlock}
          </MenuItem>
        ) : null}
        {codeLanguages.map(([id, label]) => (
          <MenuItem
            key={id}
            selected={editor?.isActive('codeBlock', { language: id })}
            onClick={() => applyCodeLanguage(id)}
          >
            {label}
          </MenuItem>
        ))}
      </Menu>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = '';
          void uploadPicked(files);
        }}
      />
    </Box>
  );
}

function BarDivider() {
  return <Divider flexItem orientation="vertical" sx={{ display: { xs: 'none', sm: 'block' } }} />;
}
