/** A dialog with one text area (reason, audit comment, resolution...) posted to the API. */
import { useForm } from '../lib/hooks.js';
import { ModalFrame, openModal, toast } from './feedback.jsx';
import { AlertBox, Field, Textarea } from './ui.jsx';

function TextDialog({ close, title, label, hint, name, submitLabel, kind, intro, warning, placeholder, send, done, onDone }) {
  const form = useForm({ [name]: '' });
  const submit = async () => {
    try {
      await send({ [name]: form.values[name].trim() });
      if (done) toast(done, 'success');
      if (onDone) onDone();
      return false;
    } catch (e) { e.handled = true; if (!form.fail(e, ['comment', 'reason', 'note'])) toast(e.message, 'error'); return true; }
  };
  // The server may name the field differently from the form (e.g. "comment" for a resolution text).
  const error = form.errors[name] || form.errors.comment || form.errors.reason || form.errors.note;
  return (
    <ModalFrame title={title} close={close} actions={[{ label: 'Cancel' }, { label: submitLabel || title, kind: kind || 'primary', onClick: submit }]}>
      <form noValidate className="stack" onSubmit={(e) => e.preventDefault()}>
        {warning || null}
        {intro ? <AlertBox kind="info">{intro}</AlertBox> : null}
        <Field label={label} hint={hint} error={error}><Textarea {...form.bind(name)} rows={3} placeholder={placeholder} /></Field>
      </form>
    </ModalFrame>
  );
}

/**
 * Opens the dialog. opts: { title, label, name ('comment'), submitLabel, kind, hint, intro, warning,
 * placeholder, send(body) -> Promise, done (success toast), onDone() }.
 */
export function openTextDialog(opts) {
  openModal(({ close }) => <TextDialog close={close} name="comment" {...opts} />);
}
