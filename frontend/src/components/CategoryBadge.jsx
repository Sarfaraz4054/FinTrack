import { getIcon } from "../utils/icons.js";

export default function CategoryBadge({ category }) {
  if (!category) return <span className="status">Uncategorized</span>;
  const Icon = getIcon(category.icon);
  return (
    <span className="category-badge" style={{ "--badge-color": category.color }}>
      <Icon size={14} />
      {category.name}
    </span>
  );
}
