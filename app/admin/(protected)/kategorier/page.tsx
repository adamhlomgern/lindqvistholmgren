import { redirect } from "next/navigation";

// Modulerna (kategorierna) hanteras nu i Kunskapsbankens kursvy.
export default function AdminCategoriesPage() {
  redirect("/admin/artiklar");
}
