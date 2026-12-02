import { ArrowRight, MapPin, Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { catalogApi, type CatalogItem } from "@/lib/api/catalog.api";

export function HomeSearch() {
  const [search, setSearch] = useState("");
  const [province, setProvince] = useState("");
  const [provinces, setProvinces] = useState<CatalogItem[]>([]);
  const navigate = useNavigate();
  useEffect(() => {
    let current = true;
    catalogApi
      .getProvinces()
      .then((items) => {
        if (current) setProvinces(items);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const query = new URLSearchParams();
    if (search.trim()) query.set("search", search.trim());
    if (province) query.set("province", province);
    navigate(`/jobs/casual${query.size ? `?${query}` : ""}`);
  };
  return (
    <>
      <form className="home-search" onSubmit={submit} role="search">
        <label className="home-search-field">
          <Search size={17} className="shrink-0 text-[#97988d]" />
          <span className="sr-only">Vị trí hoặc công việc muốn tìm</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Bạn muốn tìm công việc gì?"
          />
        </label>
        <label className="home-search-field home-search-location">
          <MapPin size={16} className="shrink-0 text-[#97988d]" />
          <span className="sr-only">Khu vực làm việc</span>
          <select
            value={province}
            onChange={(e) => setProvince(e.target.value)}
          >
            <option value="">Tất cả khu vực</option>
            {provinces.map((p) => (
              <option key={p.id} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <button className="site-button site-button-yellow" type="submit">
          Tìm việc
          <ArrowRight size={16} />
        </button>
      </form>
      <div className="home-quick-links">
        <span>Thử tìm:</span>
        {["Phục vụ", "Bán hàng", "Pha chế"].map((label) => (
          <Link
            key={label}
            to={`/jobs/casual?search=${encodeURIComponent(label)}`}
          >
            {label}
          </Link>
        ))}
      </div>
    </>
  );
}
