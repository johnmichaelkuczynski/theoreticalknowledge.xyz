import { ScrollArea } from "@/components/ui/scroll-area";
import { bookContent as paperContent } from "@shared/book-content";

// Extract table of contents from the actual book content
const createTableOfContents = () => {
  const tableOfContents: Array<{ id: string; title: string; level: number }> = [
    // Chapter 1
    { id: "chapter1", title: "Chapter 1: Inferential knowledge and logical dependence", level: 0 },
    { id: "two-kinds-knowledge", title: "Two kinds of knowledge: direct and indirect", level: 1 },
    { id: "two-kinds-dependence", title: "Two kinds of dependence-relations: causal and logical", level: 1 },
    { id: "propositions-objects", title: "Propositions the objects of belief", level: 1 },
    { id: "relations-logical", title: "Relations of logical dependence not known through observation", level: 1 },
    { id: "analytic-truth", title: "Analytic truth and analytic knowledge", level: 1 },
    { id: "knowledge-vs-awareness", title: "Knowledge vs. awareness", level: 1 },
    { id: "truths-not-objects", title: "Truths, not objects, the objects of explanation", level: 1 },
    { id: "causal-relations", title: "Causal relations known through observation", level: 1 },
    { id: "theoretical-knowledge", title: "All theoretical knowledge inferential but not vice versa", level: 1 },
    { id: "theories", title: "Theories and theoretical knowledge", level: 1 },
    { id: "causal-vs-logical", title: "Causal vs. logical necessity", level: 1 },
    { id: "concept-evidence", title: "The concept of evidence", level: 1 },
    { id: "causal-series", title: "Causal series, structure-preserving series, and information-bearing series", level: 1 },
    { id: "information-transmission", title: "Information-transmission as the basis of knowledge", level: 1 },
    
    // Chapter 2
    { id: "chapter2", title: "Chapter 2: Deduction, induction, and conditional nature of scientific knowledge", level: 0 },
    { id: "entailment-deductive", title: "Entailment and deductive inference", level: 1 },
    { id: "confirmation-inductive", title: "Confirmation and inductive inference", level: 1 },
    { id: "four-principles", title: "Four principles of logic", level: 1 },
    { id: "confirmation-relations", title: "Confirmation-relations non-objectual in nature", level: 1 },
    { id: "conditionals", title: "Conditionals", level: 1 },
    { id: "laws-nature", title: "Laws of nature often given by universal generalizations", level: 1 },
    { id: "knowledge-imperceptible", title: "Knowledge of the imperceptible identical with knowledge of conditional truth", level: 1 },
    { id: "epistemic-function", title: "The epistemic function of natural law", level: 1 },
    { id: "laws-vs-singular", title: "Laws vs. singular truths", level: 1 },
    
    // Chapter 3
    { id: "chapter3", title: "Chapter 3: Causation", level: 0 },
    { id: "causation-relation", title: "Causation a relation between events, not objects", level: 1 },
    { id: "conditions-identical", title: "Conditions identical with event-patterns", level: 1 },
    { id: "explanation-prediction", title: "Explanation, prediction, and control", level: 1 },
    { id: "freud-causation", title: "Freud on causation in relation to the development of mental illness", level: 1 },
    { id: "counterfactual-conditionals", title: "Counterfactual conditionals", level: 1 },
    { id: "david-lewis", title: "David Lewis's analysis of counterfactuals", level: 1 },
    { id: "cac", title: "The Counterfactual Analysis of Causality (CAC)", level: 1 },
    
    // Chapter 4
    { id: "chapter4", title: "Chapter 4: The Regularity Analysis of Causation", level: 0 },
    { id: "regularity-stated", title: "The Regularity Analysis of Causation stated", level: 1 },
    { id: "hume-argument-1", title: "Hume's argument for this analysis (first version)", level: 1 },
    { id: "hume-argument-2", title: "Hume's argument for this view (second version)", level: 1 },
    { id: "fallacy-part1", title: "The fallacy embodied in Hume's analysis—Part 1", level: 1 },
    { id: "fallacy-part2", title: "The fallacy embodied in Hume's analysis—Part 2", level: 1 },
    { id: "fallacy-part3", title: "The fallacy embodied in Hume's analysis—Part 3", level: 1 },
    
    // Chapter 5
    { id: "chapter5", title: "Chapter 5: Causation and the deductive-nomological model", level: 0 },
    { id: "dn-model", title: "The deductive-nomological model of explanation (DN)", level: 1 },
    { id: "problems-dn", title: "Problems with DN", level: 1 },
    { id: "nomic-vs-accidental", title: "Nomic vs. accidental generalizations", level: 1 },
    { id: "causal-knowledge", title: "Causal knowledge as differential knowledge", level: 1 },
    { id: "proportionality", title: "Causation as proportionality restoration", level: 1 },
    { id: "how-we-know", title: "How we know what causes what", level: 1 },
    { id: "singular-causation", title: "Singular causation and the falsity of the Deductive-Nomological Model", level: 1 },
    { id: "raven-paradox", title: "The Raven-Paradox", level: 1 },
    
    // Chapter 6
    { id: "chapter6", title: "Chapter 6: The Problem of Induction", level: 0 },
    { id: "what-is-induction", title: "What is the problem of induction?", level: 1 },
    { id: "problem-with-problem", title: "The problem with the problem of induction", level: 1 },
    { id: "no-enumerative", title: "No such thing as enumerative induction", level: 1 },
    { id: "discontinuity-elimination", title: "Discontinuity-elimination the essence of explanation", level: 1 },
    { id: "inference-best-explanation", title: "The justification for Inference to the Best Explanation", level: 1 },
    { id: "natural-law-induction", title: "The Concept of Natural Law in relation to the problem of induction", level: 1 },
    
    // Chapter 7
    { id: "chapter7", title: "Chapter 7: Determinism, implementation-indeterminism, and natural laws", level: 0 },
    { id: "determinism-defined", title: '"Determinism" defined', level: 1 },
    { id: "interference-effects", title: "The first reason why determinism doesn't entail complete predictability", level: 1 },
    { id: "laplaces-thesis", title: "Laplace's Thesis", level: 1 },
    { id: "supervenience", title: "Supervenience", level: 1 },
    { id: "psychological-supervenience", title: "Psychological supervenience difference from other kinds of supervenience", level: 1 },
    { id: "probability-mechanisms", title: "Probability in relation to higher-order mechanisms", level: 1 },
    
    // Chapter 8
    { id: "chapter8", title: "Chapter 8: Measurement", level: 0 },
    { id: "measurement-vs-enumeration", title: "Measurement vs. enumeration", level: 1 },
    { id: "relativization", title: "Relativization to a standard the essence of measurement", level: 1 },
    { id: "three-axioms", title: "Three axioms of measurement-theory", level: 1 },
    { id: "scalar-quantities", title: "Scalar quantities vs. vector quantities", level: 1 },
    { id: "congruence", title: "Congruence", level: 1 },
    { id: "triangulation", title: "Triangulation and precisification", level: 1 },
    { id: "metrical-conventionalism", title: "Metrical Conventionalism", level: 1 },
    { id: "extensive-vs-intensive", title: "Extensive vs. intensive magnitudes", level: 1 },
    { id: "nomic-conventionalism", title: "Nomic Conventionalism", level: 1 },
    { id: "conclusion", title: "Conclusion of the present work", level: 1 }
  ];
  
  return tableOfContents;
};

const tableOfContents = createTableOfContents();



export default function NavigationSidebar() {
  const handleNavClick = (id: string) => {
    console.log(`Clicking navigation item: ${id}`);
    
    // Try to find exact ID match
    let element = document.getElementById(id);
    console.log(`Found element by ID: ${!!element}`);
    
    // If not found, try to find the content by searching the title text
    if (!element) {
      const entry = tableOfContents.find(e => e.id === id);
      if (entry) {
        const searchText = entry.title;
        console.log(`Searching for text: ${searchText}`);
        
        // Find all elements containing this text in the document content area
        const contentArea = document.querySelector('[data-document-content]');
        if (contentArea) {
          const allElements = contentArea.querySelectorAll('h1, h2, h3, p, strong');
          for (let i = 0; i < allElements.length; i++) {
            const el = allElements[i];
            const text = el.textContent?.trim();
            if (text && (text === searchText || text.includes(searchText.replace(/^Chapter \d+:\s*/, '')))) {
              element = el as HTMLElement;
              console.log(`Found element by text search: ${el.tagName}`);
              break;
            }
          }
        }
      }
    }
    
    if (element) {
      console.log(`Scrolling to element: ${element.tagName}#${element.id || 'no-id'}`);
      element.scrollIntoView({ behavior: "smooth", block: "start" });
      
      // Add a temporary highlight to show the user where they landed
      element.style.backgroundColor = '#fef3c7';
      setTimeout(() => {
        element.style.backgroundColor = '';
      }, 2000);
    } else {
      console.log(`No element found for navigation ID: ${id}`);
    }
  };

  return (
    <aside className="w-48 bg-card shadow-sm border-r border-border sticky top-16 h-[calc(100vh-280px)]">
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
