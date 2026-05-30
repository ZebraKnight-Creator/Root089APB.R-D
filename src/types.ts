/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type FieldType = 
  | 'text' 
  | 'email' 
  | 'textarea' 
  | 'number' 
  | 'select' 
  | 'radio' 
  | 'checkbox' 
  | 'switch' 
  | 'slider' 
  | 'date' 
  | 'rating'
  | 'file';

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  description?: string;
  required: boolean;
  options?: { label: string; value: string }[]; // For select, radio
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: any;
  validation?: {
    pattern?: string;
    message?: string;
  };
}

export interface FormTheme {
  primaryColor: string;
  fontFamily: 'sans' | 'mono' | 'serif';
  borderRadius: 'none' | 'sm' | 'md' | 'lg' | 'full';
  background: 'clean' | 'glass' | 'technical' | 'organic' | 'brutal';
}

export interface FormSchema {
  id: string;
  title: string;
  description?: string;
  fields: FormField[];
  theme: FormTheme;
  submitButtonText: string;
  successMessage: string;
}

export interface AppState {
  currentForm: FormSchema | null;
  history: FormSchema[];
  isGenerating: boolean;
  error: string | null;
}
