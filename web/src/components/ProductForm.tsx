'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import { ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { nowIso } from '@/lib/format';
import type { Category, Product, ProductInput, Subcategory } from '@/lib/types';
import { Alert } from './Alert';
import { useAuth } from './AuthProvider';
import { Field } from './Field';

interface Props {
  mode: 'create' | 'edit';
  initial?: Product;
}

type FieldName = 'upcCode' | 'categoryCode' | 'subCategoryCode';
type FieldErrors = Partial<Record<FieldName, string>>;

const DUPLICATE_UPC = 'El código UPC ya existe en el catálogo.';

export function ProductForm({ mode, initial }: Props) {
  const { api, user } = useAuth();
  const router = useRouter();
  const [stamp] = useState(nowIso);

  const [upcCode, setUpcCode] = useState(initial?.upcCode ?? '');
  const [description, setDescription] = useState(initial?.upcDescription ?? '');
  const [categoryCode, setCategoryCode] = useState(initial?.categoryCode ?? '');
  const [subCategoryCode, setSubCategoryCode] = useState(initial?.subCategoryCode ?? '');
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Estos cuatro valores se muestran de solo lectura y se envían tal como se ven (HU-02.7).
  const dateAdded = initial?.dateAdded ?? stamp;
  const addedBy = initial?.addedBy ?? user?.username ?? '';
  const modifiedBy = user?.username ?? '';

  useEffect(() => {
    if (!api) {
      return;
    }
    api
      .listCategories()
      .then(setCategories)
      .catch((caught: unknown) => setFormError(errorMessage(caught)));
  }, [api]);

  // Al cambiar la categoría se recargan las subcategorías (HU-E3).
  useEffect(() => {
    if (!api || !categoryCode) {
      setSubcategories([]);
      return;
    }
    let active = true;
    api
      .listSubcategories(categoryCode)
      .then((list) => {
        if (active) {
          setSubcategories(list);
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          setFormError(errorMessage(caught));
        }
      });
    return () => {
      active = false;
    };
  }, [api, categoryCode]);

  function changeCategory(code: string) {
    setCategoryCode(code);
    setSubCategoryCode('');
    setSubcategories([]);
  }

  function validate(): FieldErrors {
    const found: FieldErrors = {};
    if (!/^\d{12}$/.test(upcCode)) {
      found.upcCode = 'El código UPC es obligatorio y debe tener 12 dígitos.';
    }
    if (!categoryCode) {
      found.categoryCode = 'La categoría es obligatoria.';
    }
    if (!subCategoryCode) {
      found.subCategoryCode = 'La subcategoría es obligatoria.';
    }
    return found;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!api) {
      return;
    }
    const found = validate();
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) {
      return;
    }

    setSaving(true);
    try {
      // HU-02.5: se revisa el listado completo antes de enviar para avisar rápido.
      const all = await api.listProducts();
      if (all.some((product) => product.upcCode === upcCode && product.id !== initial?.id)) {
        setErrors({ upcCode: DUPLICATE_UPC });
        return;
      }
      const input: ProductInput = {
        upcCode,
        upcDescription: description,
        categoryCode,
        subCategoryCode,
        dateAdded,
        addedBy,
        updatedDate: nowIso(),
        modifiedBy,
      };
      if (mode === 'edit' && initial) {
        await api.updateProduct(initial.id, input);
      } else {
        await api.createProduct(input);
      }
      router.push(`/products?saved=${mode === 'edit' ? 'updated' : 'created'}`);
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 409) {
        setErrors({ upcCode: DUPLICATE_UPC });
      } else {
        setFormError(errorMessage(caught));
      }
    } finally {
      setSaving(false);
    }
  }

  const describedBy = (name: FieldName) => (errors[name] ? `${name}-error` : undefined);

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="form">
      {formError && <Alert kind="error">{formError}</Alert>}

      <Field id="upcCode" label="Código UPC (12 dígitos)" error={errors.upcCode}>
        <input
          id="upcCode"
          inputMode="numeric"
          maxLength={12}
          value={upcCode}
          onChange={(event) => setUpcCode(event.target.value.trim())}
          aria-invalid={Boolean(errors.upcCode)}
          aria-describedby={describedBy('upcCode')}
          required
        />
      </Field>

      <Field id="upcDescription" label="Descripción">
        <input
          id="upcDescription"
          maxLength={500}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </Field>

      <Field id="categoryCode" label="Categoría" error={errors.categoryCode}>
        <select
          id="categoryCode"
          value={categoryCode}
          onChange={(event) => changeCategory(event.target.value)}
          aria-invalid={Boolean(errors.categoryCode)}
          aria-describedby={describedBy('categoryCode')}
          required
        >
          <option value="">Selecciona una categoría</option>
          {categories.map((category) => (
            <option key={category.code} value={category.code}>
              {category.name ? `${category.code} — ${category.name}` : category.code}
            </option>
          ))}
        </select>
      </Field>

      <Field
        id="subCategoryCode"
        label="Subcategoría"
        error={errors.subCategoryCode}
        hint={categoryCode ? undefined : 'Primero elige una categoría.'}
      >
        <select
          id="subCategoryCode"
          value={subCategoryCode}
          onChange={(event) => setSubCategoryCode(event.target.value)}
          disabled={!categoryCode}
          aria-invalid={Boolean(errors.subCategoryCode)}
          aria-describedby={describedBy('subCategoryCode')}
          required
        >
          <option value="">Selecciona una subcategoría</option>
          {subcategories.map((subcategory) => (
            <option key={subcategory.code} value={subcategory.code}>
              {subcategory.code}
            </option>
          ))}
        </select>
      </Field>

      <fieldset className="audit">
        <legend>Auditoría (se registra al guardar)</legend>
        <Field id="dateAdded" label="Fecha de alta">
          <input id="dateAdded" value={dateAdded} readOnly />
        </Field>
        <Field id="addedBy" label="Creado por">
          <input id="addedBy" value={addedBy} readOnly />
        </Field>
        <Field id="updatedDate" label="Fecha de modificación">
          <input id="updatedDate" value={stamp} readOnly />
        </Field>
        <Field id="modifiedBy" label="Modificado por">
          <input id="modifiedBy" value={modifiedBy} readOnly />
        </Field>
      </fieldset>

      <div className="actions">
        <button type="button" className="button" onClick={() => router.push('/products')}>
          Cancelar
        </button>
        <button type="submit" className="button primary" disabled={saving}>
          {saving ? 'Guardando…' : mode === 'edit' ? 'Guardar cambios' : 'Crear producto'}
        </button>
      </div>
    </form>
  );
}
