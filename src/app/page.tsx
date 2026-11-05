import { getHomepageData } from "@/lib/homepage-data";
import HomeClient from "@/components/HomeClient";

// Server-side dynamic rendering to always deliver up-to-date Supabase data
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { categories, restaurants, dishes } = await getHomepageData();

  return (
    <HomeClient
      initialCategories={categories}
      initialRestaurants={restaurants}
      initialDishes={dishes}
    />
  );
}
