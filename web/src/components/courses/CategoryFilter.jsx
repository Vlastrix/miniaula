import { useState } from 'react';

export default function CategoryFilter({ initial, categories }) {
  const [selected, setSelected] = useState(initial);
  return (
    <div>
      <label htmlFor="catalog-category">Categoría</label>
      <select
        id="catalog-category"
        name="categoria"
        value={selected}
        onChange={(event) => setSelected(event.target.value)}
      >
        <option value="">Todas las categorías</option>
        {selected && !categories.includes(selected) && <option value={selected}>{selected}</option>}
        {categories.map((category) => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
      </select>
    </div>
  );
}
