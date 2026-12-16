import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Trash2 } from 'lucide-react';
import { FormField } from './types';
import { TimedMediaPlayer, TimedMediaHandle } from './TimedMediaPlayer';
import { TimedComment, collectTimedComments, formatTimecode } from './surveyValues';
import { useSharedAnswers } from './useSharedAnswers';

interface Props {
  field: FormField;
  value: TimedComment[] | undefined;
  onChange: (value: TimedComment[] | undefined) => void;
  formId?: string;
}

export const MediaReviewField: React.FC<Props> = ({ field, value, onChange, formId }) => {
  const { data: shared = [] } = useSharedAnswers(formId, field.showOthers !== false);
  const others = collectTimedComments(shared.map((o) => ({ author: o.name, value: o.answers[field.id] })));
  const player = useRef<TimedMediaHandle>(null);
  const [now, setNow] = useState(0);
  const [text, setText] = useState('');
  // The comment keeps the moment the person started typing, not when they finished.
  const [markedAt, setMarkedAt] = useState<number | null>(null);
  const comments = [...(value || [])].sort((a, b) => a.t - b.t);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Math.floor(player.current?.getTime() || 0)), 500);
    return () => window.clearInterval(id);
  }, []);

  const at = markedAt ?? now;

  const add = () => {
    const clean = text.trim();
    if (!clean) return;
    onChange([...(value || []), { t: at, text: clean }]);
    setText('');
    setMarkedAt(null);
  };

  const remove = (index: number) => {
    const next = comments.filter((_, i) => i !== index);
    onChange(next.length ? next : undefined);
  };

  return (
    <div className="space-y-3">
      <TimedMediaPlayer ref={player} url={field.mediaUrl || ''} kind={field.mediaKind} />
      {field.mediaUrl && (
        <>
          <div className="space-y-2 rounded-md border p-3">
            <Textarea
              value={text}
              onChange={(e) => {
                if (!text && e.target.value) setMarkedAt(Math.floor(player.current?.getTime() || 0));
                if (!e.target.value) setMarkedAt(null);
                setText(e.target.value);
              }}
              placeholder={field.placeholder || 'Votre commentaire sur ce passage...'}
              rows={2}
              maxLength={1000}
              className="w-full"
            />
            <Button type="button" size="sm" onClick={add} disabled={!text.trim()}>
              Commenter à {formatTimecode(at)}
            </Button>
          </div>
          {comments.length > 0 && (
            <ul className="space-y-1.5">
              {comments.map((c, i) => (
                <li key={`${c.t}-${i}`} className="flex items-start gap-2 rounded-md border p-2 text-sm">
                  <button
                    type="button"
                    onClick={() => player.current?.seek(c.t)}
                    className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-primary hover:underline"
                    title="Revenir à ce passage"
                  >
                    {formatTimecode(c.t)}
                  </button>
                  <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">{c.text}</span>
                  <button type="button" onClick={() => remove(i)} aria-label="Supprimer le commentaire" className="shrink-0 text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {others.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">Commentaires des autres participants</p>
              <ul className="max-h-72 space-y-1.5 overflow-y-auto">
                {others.map((c, i) => (
                  <li key={i} className="flex items-start gap-2 rounded-md border bg-muted/30 p-2 text-sm">
                    <button
                      type="button"
                      onClick={() => player.current?.seek(c.t)}
                      className="shrink-0 rounded bg-background px-1.5 py-0.5 font-mono text-xs text-primary hover:underline"
                      title="Aller à ce passage"
                    >
                      {formatTimecode(c.t)}
                    </button>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs text-muted-foreground">{c.author}</span>
                      <span className="whitespace-pre-wrap break-words">{c.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
};
