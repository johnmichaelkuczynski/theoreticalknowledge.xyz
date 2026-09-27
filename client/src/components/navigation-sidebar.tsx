import { ScrollArea } from "@/components/ui/scroll-area";
import { extractTableOfContents } from "@shared/book-content";

// Table of contents is derived directly from the real headings in the book
// content (see extractTableOfContents), so the ids assigned here always
// match the ids injected onto the corresponding headings when the document
// body is rendered (see document-content.tsx).
const tableOfContents = extractTableOfContents();



export default function NavigationSidebar() {
  const handleNavClick = (id: string) => {
    // Headings in the document body are given the exact same id (see
    // document-content.tsx), so a direct id lookup is reliable here.
    const element = document.getElementById(id);

    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });

      // Add a temporary highlight to show the user where they landed
      element.style.backgroundColor = '#fef3c7';
      setTimeout(() => {
        element.style.backgroundColor = '';
      }, 2000);
    }
  };

  return (
    <aside className="w-full bg-card shadow-sm border-r border-border sticky top-16 h-[calc(100vh-4rem)]">
      <div className="p-3 h-full flex flex-col">
        <h3 className="font-inter font-semibold text-sm text-foreground mb-3 flex-shrink-0">
          Table of Contents
        </h3>
        <ScrollArea className="flex-1 h-full">
          <div className="pr-2">
            <nav className="space-y-1">
              {tableOfContents.map((entry) => (
                <button
                  key={entry.id}
                  onClick={() => handleNavClick(entry.id)}
                  className={`block w-full text-left px-2 py-1.5 text-xs hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-700 dark:hover:text-blue-300 rounded transition-colors font-normal ${
                    entry.level === 0 ? 'text-slate-800 dark:text-slate-200' : 
                    entry.level === 1 ? 'pl-4 text-slate-700 dark:text-slate-300' : 
                    'pl-6 text-slate-700 dark:text-slate-300'
                  }`}
                  title={entry.title}
                >
                  <span className="block text-xs leading-tight whitespace-normal">
                    {entry.title}
                  </span>
                </button>
              ))}
            </nav>
          </div>
        </ScrollArea>
      </div>
    </aside>
  );
}
