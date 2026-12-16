import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { FormData, FormSubmission } from './types';
import { FormRendererStepped } from './FormRendererStepped';
import { FormThemeWrapper } from './FormThemeWrapper';
import { evaluateFieldVisibility } from './conditionalLogic';
import { FormThankYou } from './FormThankYou';
import { DatePollField } from './DatePollField';
import { MediaReviewField } from './MediaReviewField';

interface FormRendererProps {
  form: FormData;
  onSubmit?: (submission: FormSubmission) => void;
}

export const FormRenderer: React.FC<FormRendererProps> = ({ form, onSubmit }) => {
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [startedAt] = useState(() => Date.now());

  // Delegate to stepped renderer if display mode is "stepped"
  if (form.settings.displayMode === 'stepped') {
    return (
      <div className="max-w-2xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <FormRendererStepped form={form} onSubmit={onSubmit} />
      </div>
    );
  }

  const updateFieldValue = (fieldId: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [fieldId]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();


    
    setIsSubmitting(true);

    const missingFields = form.fields
      .filter(field => field.required && !formData[field.id])
      .map(field => field.label);

    if (missingFields.length > 0) {
      toast.error(`Champs obligatoires manquants: ${missingFields.join(', ')}`);
      setIsSubmitting(false);
      return;
    }

    try {
      const { data: response, error } = await supabase.functions.invoke('form-submission-handler', {
        body: {
          formId: form.id,
          data: formData,
          honeypot: honeypot,
          elapsedMs: Date.now() - startedAt,
        }
      });

      if (error) {
        throw error;
      }

      const submission: FormSubmission = {
        id: response?.submissionId || `submission_${Date.now()}`,
        formId: form.id,
        data: formData,
        submittedAt: new Date().toISOString()
      };

      onSubmit?.(submission);
      setIsComplete(true);
      setFormData({});
    } catch {
      toast.error('Erreur lors de l\'envoi du formulaire');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = "w-full max-w-full box-border";

  const renderField = (field: any) => {
    switch (field.type) {
      case 'text':
      case 'email':
      case 'tel':
      case 'number':
        return (
          <Input
            type={field.type}
            value={formData[field.id] || ''}
            onChange={(e) => updateFieldValue(field.id, e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
            min={field.min}
            max={field.max}
            maxLength={field.maxLength}
            className={inputClass}
          />
        );

      case 'date':
        return (
          <Input
            type="date"
            value={formData[field.id] || ''}
            onChange={(e) => updateFieldValue(field.id, e.target.value)}
            required={field.required}
            className={inputClass}
          />
        );

      case 'time':
        return (
          <Input
            type="time"
            value={formData[field.id] || ''}
            onChange={(e) => updateFieldValue(field.id, e.target.value)}
            required={field.required}
            className={inputClass}
          />
        );

      case 'url':
        return (
          <Input
            type="url"
            value={formData[field.id] || ''}
            onChange={(e) => updateFieldValue(field.id, e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
            className={inputClass}
          />
        );

      case 'textarea':
        return (
          <Textarea
            value={formData[field.id] || ''}
            onChange={(e) => updateFieldValue(field.id, e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
            maxLength={field.maxLength}
            rows={4}
            className="w-full max-w-full box-border"
          />
        );

      case 'select':
        return (
          <Select
            value={formData[field.id] || ''}
            onValueChange={(value) => updateFieldValue(field.id, value)}
          >
            <SelectTrigger className="w-full max-w-full">
              <SelectValue placeholder={field.placeholder} />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map((option: string, index: number) => (
                <SelectItem key={index} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case 'checkbox':
        return (
          <div className="space-y-2">
            {field.options?.map((option: string, index: number) => (
              <div key={index} className="flex items-center space-x-2">
                <Checkbox
                  id={`${field.id}_${index}`}
                  checked={(formData[field.id] || []).includes(option)}
                  onCheckedChange={(checked) => {
                    const currentValues = formData[field.id] || [];
                    if (checked) {
                      updateFieldValue(field.id, [...currentValues, option]);
                    } else {
                      updateFieldValue(field.id, currentValues.filter((v: string) => v !== option));
                    }
                  }}
                />
                <Label htmlFor={`${field.id}_${index}`}>{option}</Label>
              </div>
            ))}
          </div>
        );

      case 'radio':
        return (
          <RadioGroup
            value={formData[field.id] || ''}
            onValueChange={(value) => updateFieldValue(field.id, value)}
          >
            {field.options?.map((option: string, index: number) => (
              <div key={index} className="flex items-center space-x-2">
                <RadioGroupItem value={option} id={`${field.id}_${index}`} />
                <Label htmlFor={`${field.id}_${index}`}>{option}</Label>
              </div>
            ))}
          </RadioGroup>
        );

      case 'rating':
        return (
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => updateFieldValue(field.id, star)}
                className={`text-2xl ${formData[field.id] >= star ? 'text-yellow-400' : 'text-muted-foreground'}`}
              >
                ★
              </button>
            ))}
          </div>
        );

      case 'date_poll':
        return <DatePollField formId={form.id} field={field} value={formData[field.id]} onChange={(v) => updateFieldValue(field.id, v)} />;

      case 'media_review':
        return <MediaReviewField formId={form.id} field={field} value={formData[field.id]} onChange={(v) => updateFieldValue(field.id, v)} />;

      case 'heading':
        return <h3 className="text-lg font-semibold">{field.label}</h3>;

      case 'paragraph':
        return <p className="text-muted-foreground whitespace-pre-wrap">{field.description || field.placeholder}</p>;

      default:
        return null;
    }
  };

  const theme = form.settings.formTheme;
  const buttonStyle: React.CSSProperties = theme?.buttonColor ? {
    backgroundColor: theme.buttonColor,
    color: theme.buttonTextColor || '#ffffff',
    borderColor: theme.buttonColor,
  } : {};

  if (isComplete) {
    return (
      <FormThemeWrapper theme={theme}>
        <div className="max-w-2xl mx-auto">
          <FormThankYou
            config={form.settings.thankYouPage}
            fallbackMessage={form.settings.successMessage}
            redirectUrl={form.settings.redirectUrl}
          />
        </div>
      </FormThemeWrapper>
    );
  }

  return (
    <FormThemeWrapper theme={theme}>
      <Card className="max-w-2xl mx-auto overflow-hidden" style={theme?.backgroundImage ? { background: 'transparent', border: 'none' } : undefined}>
        <CardHeader className="px-4 sm:px-6">
          <CardTitle className="text-xl sm:text-2xl">{form.name}</CardTitle>
          {form.description && (
            <p className="text-sm text-muted-foreground">{form.description}</p>
          )}
        </CardHeader>
        <CardContent className="px-4 sm:px-6">
          <form onSubmit={handleSubmit} className="space-y-6 overflow-hidden">
            <div 
              className="absolute left-[-9999px]" 
              aria-hidden="true"
              style={{ position: 'absolute', left: '-9999px' }}
            >
              <input
                type="text"
                name="fx_hp_check"
                id="fx_hp_check"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                readOnly
                data-lpignore="true"
                data-form-type="other"
              />
            </div>


            {form.fields.map((field) => {
              const isVisible = evaluateFieldVisibility(field, formData, form.fields);
              if (!isVisible) return null;

              return (
                <div 
                  key={field.id} 
                  className={`space-y-2 ${field.width === 'half' ? 'w-full sm:w-1/2 sm:inline-block sm:pr-2' : 'w-full'}`}
                >
                  {field.type !== 'heading' && field.type !== 'paragraph' && (
                    <>
                      <Label htmlFor={field.id}>
                        {field.label}
                        {field.required && <span className="text-destructive ml-1">*</span>}
                      </Label>
                      {field.description && (
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{field.description}</p>
                      )}
                    </>
                  )}
                  {renderField(field)}
                </div>
              );
            })}
            
            <Button type="submit" disabled={isSubmitting} className="w-full" style={buttonStyle}>
              {isSubmitting ? 'Envoi en cours...' : form.settings.submitButtonText}
            </Button>
          </form>
        </CardContent>
      </Card>
    </FormThemeWrapper>
  );
};
