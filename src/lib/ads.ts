import { prisma } from './prisma';

export type SidebarAdView = {
  uuid: string;
  title: string;
  description: string | null;
  image: string;
  url: string;
};

export async function getSidebarAds(limit = 4): Promise<SidebarAdView[]> {
  const records = await prisma.sidebarAd.findMany({
    where: { isActive: true },
    orderBy: [{ position: 'asc' }, { id: 'asc' }],
    take: limit,
  });
  return records.map((ad) => ({
    uuid: ad.uuid,
    title: ad.title,
    description: ad.description,
    image: ad.image,
    url: ad.url,
  }));
}
