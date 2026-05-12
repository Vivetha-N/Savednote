import type { SectionKey } from "@/src/store/academy-store";
import { sectionTabs } from "@/src/store/academy-store";

type AcademyNavigationProps = {
  activeSection: SectionKey;
  onSectionChange: (section: SectionKey) => void;
};

export function AcademyNavigation({
  activeSection,
  onSectionChange,
}: AcademyNavigationProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto w-full max-w-7xl px-5 py-4 sm:px-8">
        <div className="flex items-center justify-between gap-6">
          <div className="flex min-w-0 items-center gap-8">
            <div className="text-2xl font-bold tracking-tight text-blue-600">
              Stellar Academy
            </div>
            <nav className="hidden items-center gap-6 md:flex">
              {sectionTabs.map((tab) => {
                const isActive = tab.key === activeSection;

                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => onSectionChange(tab.key)}
                    className={`border-b-2 pb-1 text-sm font-medium transition ${
                      isActive
                        ? "border-blue-500 text-blue-600"
                        : "border-transparent text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center gap-4 text-slate-600">
            <span aria-hidden="true">AL</span>
            <span aria-hidden="true">ST</span>
            <span
              className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-sm text-white"
              aria-hidden="true"
            >
              A
            </span>
          </div>
        </div>

        <nav className="mt-4 grid grid-cols-6 gap-1 md:hidden">
          {sectionTabs.map((tab) => {
            const isActive = tab.key === activeSection;

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onSectionChange(tab.key)}
                className={`min-w-0 rounded-full border px-1 py-2 text-[0.68rem] font-semibold leading-none tracking-tight transition ${
                  isActive
                    ? "border-blue-500 bg-blue-50 text-blue-600"
                    : "border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                <span className="block truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
