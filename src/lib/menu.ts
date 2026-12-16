import type { Category, MenuData } from '@prisma/client';
import { prisma } from './prisma';

type MenuRecord = MenuData & { category: Category | null };

export type MenuLink = {
  uuid: string;
  label: string;
  href: string;
  description: string | null;
};

export type MenuItem = MenuLink & {
  isMega: boolean;
  children: MenuLink[];
};

function hrefFor(item: MenuRecord): string {
  if (item.type === 'Category') return item.category ? `/kategori/${item.category.slug}` : '#';
  if (item.type === 'Link') return item.url ?? '#';
  return '#';
}

function toLink(item: MenuRecord): MenuLink {
  return {
    uuid: item.uuid,
    label: item.label,
    href: hrefFor(item),
    description: item.category ? (item.category.desc ?? item.category.descSeo) : null,
  };
}

export async function getMenu(): Promise<MenuItem[]> {
  const records = await prisma.menuData.findMany({
    where: { isActive: true },
    include: { category: true },
    orderBy: [{ position: 'asc' }, { id: 'asc' }],
  });

  const childrenByParent = new Map<string, MenuRecord[]>();
  const roots: MenuRecord[] = [];

  for (const record of records) {
    if (record.parentUuid) {
      const list = childrenByParent.get(record.parentUuid) ?? [];
      list.push(record);
      childrenByParent.set(record.parentUuid, list);
    } else {
      roots.push(record);
    }
  }

  const menu: MenuItem[] = [];
  for (const root of roots) {
    const children = (childrenByParent.get(root.uuid) ?? []).map(toLink);
    if (root.type === 'Group' && children.length === 0) continue;
    menu.push({ ...toLink(root), isMega: root.isMega, children });
  }
  return menu;
}
