import React from 'react';
import { Controller, useFormContext, type FieldValues, type Path } from 'react-hook-form';
import { FormField } from '../FormField';
import { SelectField } from '../SelectField';
import { RadioGroupField } from '../RadioGroupField';
import { SwitchField } from '../SwitchField';
import { Autocomplete, type AutocompleteOption } from '../Autocomplete';

export type FieldType = 'text' | 'email' | 'password' | 'number' | 'textarea' | 'date' | 'autocomplete' | 'switch' | 'select' | 'radio';

export interface BaseFieldProps {
  name: string;
  label?: string;
  required?: boolean;
  error?: string;
  helperText?: string;
  containerClassName?: string;
  disabled?: boolean;
}

export interface SelectOption {
  value: string | number;
  label: string;
}

export interface TextFieldProps extends BaseFieldProps {
  type: 'text' | 'email' | 'password' | 'number' | 'textarea' | 'date';
  value?: string | number;
  onChange?: (value: string | number | undefined) => void;
  placeholder?: string;
  minLength?: number;
  maxLength?: number;
  min?: string;
  max?: string;
  autoFocus?: boolean;
  showPasswordToggle?: boolean;
  leadingIcon?: string;
}

export interface AutocompleteFieldProps extends BaseFieldProps {
  type: 'autocomplete';
  value?: string | number | null;
  onChange?: (value: string | number | null) => void;
  options: AutocompleteOption[];
  placeholder?: string;
  loading?: boolean;
}

export interface SwitchFieldProps extends BaseFieldProps {
  type: 'switch';
  value?: boolean;
  onChange?: (value: boolean) => void;
  labelPlacement?: 'start' | 'end' | 'top' | 'bottom';
}

export interface SelectFieldProps extends BaseFieldProps {
  type: 'select';
  value?: string | number | null;
  onChange?: (value: string | number | null) => void;
  options: SelectOption[];
  placeholder?: string;
}

export interface RadioFieldProps extends BaseFieldProps {
  type: 'radio';
  value?: string | number | null;
  onChange?: (value: string | number | null) => void;
  options: SelectOption[];
  direction?: 'row' | 'column';
}

export type FieldControllerProps =
  | TextFieldProps
  | AutocompleteFieldProps
  | SwitchFieldProps
  | SelectFieldProps
  | RadioFieldProps;

const fieldSpacing = (containerClassName?: string) => containerClassName ?? 'mb-0';

/**
 * Unified form field for react-hook-form and standalone usage.
 * All types share pl-field label, input, hint, and error styling.
 */
export const FieldController: React.FC<FieldControllerProps> = (props) => {
  const {
    name,
    label,
    required,
    error,
    helperText,
    containerClassName,
    disabled = false,
  } = props;

  let formContext: ReturnType<typeof useFormContext> | null = null;
  try {
    formContext = useFormContext();
  } catch {
    // standalone
  }

  const spacing = fieldSpacing(containerClassName);

  const renderSelect = (
    value: string | number | null | undefined,
    onValueChange: (v: string | number | null) => void,
    onBlur?: (e: React.FocusEvent<HTMLSelectElement>) => void,
    fieldError?: string
  ) => {
    const selectProps = props as SelectFieldProps;
    return (
      <SelectField
        id={name}
        name={name}
        label={label}
        value={value ?? ''}
        onChange={(e) => {
          const raw = e.target.value;
          const opt = selectProps.options.find((o) => String(o.value) === raw);
          const next = opt ? opt.value : raw || null;
          onValueChange(next);
        }}
        onBlur={onBlur}
        options={selectProps.options}
        placeholder={selectProps.placeholder}
        required={required}
        disabled={disabled}
        error={fieldError}
        helperText={helperText}
        containerClassName={spacing}
      />
    );
  };

  const renderRadio = (
    value: string | number | null | undefined,
    onValueChange: (v: string | number | null) => void,
    fieldError?: string
  ) => {
    const radioProps = props as RadioFieldProps;
    return (
      <RadioGroupField
        name={name}
        label={label}
        value={value}
        onChange={(v) => onValueChange(v)}
        options={radioProps.options}
        direction={radioProps.direction}
        required={required}
        disabled={disabled}
        error={fieldError}
        helperText={helperText}
        containerClassName={spacing}
      />
    );
  };

  const renderSwitch = (
    checked: boolean,
    onCheckedChange: (v: boolean) => void,
    onBlur?: () => void,
    fieldError?: string
  ) => {
    const switchProps = props as SwitchFieldProps;
    const placement =
      switchProps.labelPlacement === 'start' || switchProps.labelPlacement === 'end'
        ? switchProps.labelPlacement
        : 'end';
    return (
      <SwitchField
        id={name}
        name={name}
        label={label}
        checked={checked}
        onChange={onCheckedChange}
        onBlur={onBlur}
        required={required}
        disabled={disabled}
        error={fieldError}
        helperText={helperText}
        labelPlacement={placement}
        containerClassName={spacing}
      />
    );
  };

  if (formContext) {
    return (
      <Controller
        name={name as Path<FieldValues>}
        control={formContext.control}
        render={({ field, fieldState }) => {
          const fieldError = fieldState.error?.message || error;

          if (
            props.type !== 'autocomplete' &&
            props.type !== 'switch' &&
            props.type !== 'select' &&
            props.type !== 'radio'
          ) {
            const textProps = props as TextFieldProps;
            const fieldValue =
              textProps.type === 'date' && field.value != null
                ? String(field.value).slice(0, 10)
                : field.value ?? textProps.value ?? '';
            return (
              <FormField
                label={label}
                type={textProps.type}
                value={fieldValue}
                onChange={(e) => {
                  let value: string | number | undefined;
                  if (textProps.type === 'number') {
                    value = e.target.value === '' ? undefined : Number(e.target.value);
                  } else if (textProps.type === 'date') {
                    value = e.target.value;
                  } else {
                    value = e.target.value;
                  }
                  field.onChange(value);
                  textProps.onChange?.(value);
                }}
                onBlur={field.onBlur}
                placeholder={textProps.placeholder}
                required={required}
                error={fieldError}
                helperText={helperText}
                containerClassName={spacing}
                disabled={disabled}
                autoFocus={textProps.autoFocus}
                minLength={textProps.minLength}
                maxLength={textProps.maxLength}
                min={textProps.min}
                max={textProps.max}
                name={name}
                id={name}
                showPasswordToggle={textProps.showPasswordToggle}
                leadingIcon={textProps.leadingIcon}
              />
            );
          }

          if (props.type === 'autocomplete') {
            const autocompleteProps = props as AutocompleteFieldProps;
            return (
              <Autocomplete
                label={label}
                value={field.value ?? autocompleteProps.value ?? null}
                onChange={(value) => {
                  field.onChange(value);
                  autocompleteProps.onChange?.(value);
                }}
                options={autocompleteProps.options}
                placeholder={autocompleteProps.placeholder}
                required={required}
                error={fieldError}
                helperText={helperText}
                containerClassName={spacing}
                disabled={disabled}
                loading={autocompleteProps.loading}
              />
            );
          }

          if (props.type === 'select') {
            return renderSelect(
              field.value,
              (v) => {
                field.onChange(v);
                (props as SelectFieldProps).onChange?.(v);
              },
              field.onBlur,
              fieldError
            );
          }

          if (props.type === 'radio') {
            return renderRadio(
              field.value,
              (v) => {
                field.onChange(v);
                (props as RadioFieldProps).onChange?.(v);
              },
              fieldError
            );
          }

          if (props.type === 'switch') {
            return renderSwitch(
              field.value ?? false,
              (v) => {
                field.onChange(v);
                (props as SwitchFieldProps).onChange?.(v);
              },
              field.onBlur,
              fieldError
            );
          }

          return <></>;
        }}
      />
    );
  }

  // Standalone mode
  if (
    props.type !== 'autocomplete' &&
    props.type !== 'switch' &&
    props.type !== 'select' &&
    props.type !== 'radio'
  ) {
    const textProps = props as TextFieldProps;
    return (
      <FormField
        label={label}
        type={textProps.type}
        value={textProps.value ?? ''}
        onChange={(e) => {
          const value =
            textProps.type === 'number'
              ? e.target.value === ''
                ? ''
                : Number(e.target.value)
              : e.target.value;
          textProps.onChange?.(value as string | number | undefined);
        }}
        placeholder={textProps.placeholder}
        required={required}
        error={error}
        helperText={helperText}
        containerClassName={spacing}
        disabled={disabled}
        autoFocus={textProps.autoFocus}
        minLength={textProps.minLength}
        maxLength={textProps.maxLength}
        min={textProps.min}
        max={textProps.max}
        name={name}
        id={name}
        showPasswordToggle={textProps.showPasswordToggle}
        leadingIcon={textProps.leadingIcon}
      />
    );
  }

  if (props.type === 'select') {
    const selectProps = props as SelectFieldProps;
    return renderSelect(selectProps.value, (v) => selectProps.onChange?.(v), undefined, error);
  }

  if (props.type === 'radio') {
    const radioProps = props as RadioFieldProps;
    return renderRadio(radioProps.value, (v) => radioProps.onChange?.(v), error);
  }

  if (props.type === 'autocomplete') {
    const autocompleteProps = props as AutocompleteFieldProps;
    return (
      <Autocomplete
        label={label}
        value={autocompleteProps.value ?? null}
        onChange={(value) => autocompleteProps.onChange?.(value)}
        options={autocompleteProps.options}
        placeholder={autocompleteProps.placeholder}
        required={required}
        error={error}
        helperText={helperText}
        containerClassName={spacing}
        disabled={disabled}
        loading={autocompleteProps.loading}
      />
    );
  }

  if (props.type === 'switch') {
    const switchProps = props as SwitchFieldProps;
    return renderSwitch(switchProps.value ?? false, (v) => switchProps.onChange?.(v), undefined, error);
  }

  return <></>;
};
