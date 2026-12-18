# Components Structure

This directory follows the **Atomic Design** pattern for organizing components.

## Folder Structure

```
components/
├── atoms/          # Basic building blocks (Button, Input, Label, etc.)
├── molecules/       # Simple combinations of atoms (FormField, Card, etc.)
├── organisms/       # Complex components (Navbar, Sidebar, Layout)
└── ...
```

## Atoms

Basic, reusable UI elements that cannot be broken down further:
- **Button**: Material UI Button wrapper with custom variants
- **Input**: Material UI TextField wrapper with error handling
- **Label**: Form label component with required indicator
- **Chip**: Material UI Chip wrapper
- **Spinner**: Material UI CircularProgress wrapper

## Molecules

Simple combinations of atoms that form functional units:
- **FormField**: Input + Label + Error message
- **Card**: Material UI Card with title support
- **Alert**: Material UI Alert wrapper

## Usage

```tsx
// Import from atoms
import { Button, Input, Label } from '@/components/atoms';

// Import from molecules
import { FormField, Card } from '@/components/molecules';

// Use in components
<FormField
  label="Email"
  type="email"
  placeholder="Enter email"
  error={errors.email?.message}
/>
```

## Styling

All components use:
- **Material UI (MUI)** for base component functionality
- **Tailwind CSS v4** for styling and utilities
- **cn()** utility for merging class names
