/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { FormSchema, FormField } from '../types';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Checkbox } from './ui/checkbox';
import { Switch } from './ui/switch';
import { Slider } from './ui/slider';
import { Badge } from './ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './ui/card';
import { cn } from '@/lib/utils';
import { Star, Loader2, CheckCircle2, HelpCircle } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'motion/react';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';

interface FormRendererProps {
  schema: FormSchema;
  onSubmit: (data: any) => void;
  preview?: boolean;
}

export const FormRenderer: React.FC<FormRendererProps> = ({ schema, onSubmit, preview = false }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Build Zod Schema dynamically
  const formValues: Record<string, any> = {};
  const schemaShape: Record<string, any> = {};

  schema.fields.forEach((field) => {
    let validator: any = z.any();
    
    if (field.type === 'email') {
      validator = z.string().email('Invalid email address');
    } else if (field.type === 'text' || field.type === 'textarea') {
      validator = z.string();
    } else if (field.type === 'number') {
      validator = z.number();
    } else if (field.type === 'checkbox' || field.type === 'switch') {
      validator = z.boolean();
    }

    if (field.required) {
      if (field.type === 'text' || field.type === 'textarea' || field.type === 'email') {
        validator = validator.min(1, `${field.label} is required`);
      } else {
        validator = validator.refine((v: any) => v !== undefined && v !== null, `${field.label} is required`);
      }
    } else {
      validator = validator.optional().nullable();
    }

    schemaShape[field.id] = validator;
    formValues[field.id] = field.defaultValue ?? (field.type === 'checkbox' || field.type === 'switch' ? false : '');
  });

  const dynamicSchema = z.object(schemaShape);
  const { control, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: zodResolver(dynamicSchema),
    defaultValues: formValues,
  });

  const handleFormSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      if (!preview && schema.id && schema.id !== 'welcome') {
        const path = `forms/${schema.id}/submissions`;
        await addDoc(collection(db, path), {
          formId: schema.id,
          data,
          submittedAt: serverTimestamp(),
        });
      }
      
      console.log('Form Submitted Success:', data);
      onSubmit(data);
      
      if (!preview) {
        setIsSuccess(true);
        setTimeout(() => setIsSuccess(false), 5000);
        reset();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `forms/${schema.id}/submissions`);
      toast.error('Submission failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const themeStyles = {
    borderRadius: {
      none: 'rounded-none',
      sm: 'rounded-sm',
      md: 'rounded-md',
      lg: 'rounded-lg',
      full: 'rounded-2xl',
    }[schema.theme.borderRadius],
    font: {
      sans: 'font-sans',
      mono: 'font-mono text-sm',
      serif: 'font-serif text-lg',
    }[schema.theme.fontFamily],
  };

  const renderField = (field: FormField) => {
    return (
      <div key={field.id} className="space-y-2 mb-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
        <div className="flex justify-between items-center">
          <Label htmlFor={field.id} className="text-sm font-medium">
            {field.label}
            {field.required && <span className="text-destructive ml-1">*</span>}
          </Label>
          {preview && (
            <Tooltip>
              <TooltipTrigger 
                render={
                  <Badge variant="outline" className="text-[10px] scale-90 opacity-50 uppercase cursor-help">
                    {field.type}
                  </Badge>
                }
              />
              <TooltipContent>
                <p>Input type: {field.type}</p>
              </TooltipContent>
            </Tooltip>
          )}
        </div>

        <Controller
          name={field.id}
          control={control}
          render={({ field: { onChange, value } }) => {
            switch (field.type) {
              case 'textarea':
                return <Textarea id={field.id} placeholder={field.placeholder} onChange={onChange} value={(value as string) || ''} className={themeStyles.borderRadius} />;
              case 'checkbox':
                return (
                  <div className="flex items-center space-x-2">
                    <Checkbox id={field.id} checked={!!value} onCheckedChange={onChange} />
                    {field.description && <p className="text-xs text-muted-foreground">{field.description}</p>}
                  </div>
                );
              case 'switch':
                return (
                  <div className="flex items-center justify-between p-2 border rounded-lg">
                    <div className="space-y-0.5">
                      <Label className="text-xs">{field.label}</Label>
                      {field.description && <p className="text-[10px] text-muted-foreground">{field.description}</p>}
                    </div>
                    <Switch checked={!!value} onCheckedChange={onChange} />
                  </div>
                );
              case 'slider':
                return (
                  <div className="space-y-4 pt-2">
                    <Slider 
                      value={[(value as number) || field.min || 0]} 
                      min={field.min} 
                      max={field.max} 
                      step={field.step} 
                      onValueChange={(vals) => onChange(vals[0])} 
                    />
                    <div className="flex justify-between text-[10px] text-muted-foreground">
                      <span>{field.min}</span>
                      <span className="font-bold text-primary">{(value as number) || field.min}</span>
                      <span>{field.max}</span>
                    </div>
                  </div>
                );
              case 'select':
                return (
                  <select
                    id={field.id}
                    onChange={(e) => onChange(e.target.value)}
                    value={(value as string) || ''}
                    className={cn(
                      "flex h-10 w-full rounded-md border border-input bg-zinc-950 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
                      themeStyles.borderRadius
                    )}
                  >
                    <option value="" className="bg-zinc-900 text-zinc-500">Select an option...</option>
                    {field.options?.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-zinc-900 text-white">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                );
              case 'radio':
                return (
                  <div className="flex flex-col gap-2 pt-1">
                    {field.options?.map((opt) => (
                      <label key={opt.value} className="flex items-center gap-3 cursor-pointer group text-sm font-medium">
                        <input
                          type="radio"
                          name={field.id}
                          value={opt.value}
                          checked={value === opt.value}
                          onChange={() => onChange(opt.value)}
                          className="w-4 h-4 text-purple-600 bg-zinc-950 border-input accent-purple-600 cursor-pointer"
                        />
                        <span className="text-zinc-300 group-hover:text-white transition-colors">{opt.label}</span>
                      </label>
                    ))}
                  </div>
                );
              case 'date':
                return (
                  <Input
                    id={field.id}
                    type="date"
                    onChange={onChange}
                    value={(value as string) || ''}
                    className={cn("bg-zinc-950 border-input text-white", themeStyles.borderRadius)}
                  />
                );
              case 'file':
                return (
                  <div className="flex flex-col gap-2 items-center justify-center border border-dashed border-zinc-700 rounded-lg p-6 bg-zinc-950/40 hover:bg-zinc-900/40 transition-colors cursor-pointer group relative">
                    <input
                      id={field.id}
                      type="file"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        onChange(file ? file.name : '');
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="text-center">
                      <p className="text-xs text-zinc-400 group-hover:text-white transition-colors">
                        Click or drag to upload files
                      </p>
                      <p className="text-[10px] text-zinc-600 mt-1 font-mono">Max size 50MB</p>
                      {value && (
                        <p className="text-xs text-purple-400 font-bold mt-2 truncate max-w-xs">✓ {value as string}</p>
                      )}
                    </div>
                  </div>
                );
              case 'rating':
                return (
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Tooltip key={star}>
                        <TooltipTrigger
                          render={
                            <button
                              type="button"
                              onClick={() => onChange(star)}
                              className={cn(
                                "transition-colors",
                                ((value as number) || 0) >= star ? "text-yellow-400" : "text-muted"
                              )}
                            >
                              <Star className="w-6 h-6 fill-current" />
                            </button>
                          }
                        />
                        <TooltipContent side="bottom">
                          <p>Rate {star} star{star > 1 ? 's' : ''}</p>
                        </TooltipContent>
                      </Tooltip>
                    ))}
                  </div>
                );
              default:
                return <Input id={field.id} type={field.type} placeholder={field.placeholder} onChange={onChange} value={(value as string) || ''} className={themeStyles.borderRadius} />;
            }
          }}
        />
        
        {field.description && field.type !== 'checkbox' && (
          <p className="text-xs text-muted-foreground">{field.description}</p>
        )}
        
        {errors[field.id] && (
          <p className="text-xs font-medium text-destructive">
            {errors[field.id]?.message as string}
          </p>
        )}
      </div>
    );
  };

  return (
    <Card className={cn(
      "w-full max-w-xl mx-auto shadow-xl transition-all duration-500",
      themeStyles.borderRadius,
      themeStyles.font,
      schema.theme.background === 'glass' && "bg-white/70 backdrop-blur-xl border-white/20",
      schema.theme.background === 'technical' && "border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]",
      schema.theme.background === 'brutal' && "border-antialiased bg-black text-white rounded-none",
      schema.theme.background === 'organic' && "bg-[#FAF9F6] border-none shadow-sm"
    )}>
      <CardHeader>
        <CardTitle className="text-3xl font-bold tracking-tight">{schema.title}</CardTitle>
        {schema.description && <CardDescription className={cn(schema.theme.background === 'brutal' && "text-gray-400")}>{schema.description}</CardDescription>}
      </CardHeader>
      <form onSubmit={handleSubmit(handleFormSubmit)}>
        <CardContent>
          {schema.fields.map(renderField)}
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button 
                  type="submit" 
                  disabled={isSubmitting || isSuccess}
                  className={cn(
                    "w-full transition-all active:scale-95 group",
                    themeStyles.borderRadius,
                    schema.theme.background === 'brutal' && "bg-lime-400 text-black hover:bg-lime-500 font-bold uppercase tracking-widest"
                  )}
                  style={{ backgroundColor: schema.theme.background !== 'brutal' ? schema.theme.primaryColor : undefined }}
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : isSuccess ? (
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                  ) : null}
                  {isSuccess ? 'Response Saved' : schema.submitButtonText}
                </Button>
              }
            />
            <TooltipContent>
              <p>{preview ? "Preview mode: Submissions are logged to console" : "Submit response to cloud"}</p>
            </TooltipContent>
          </Tooltip>
          
          {isSuccess && (
            <motion.p 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs text-center text-green-500 font-medium"
            >
              {schema.successMessage}
            </motion.p>
          )}
        </CardFooter>
      </form>
    </Card>
  );
};
