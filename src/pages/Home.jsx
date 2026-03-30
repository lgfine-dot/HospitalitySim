import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAllScenarios } from '../data/scenarioStore';
import { seedDemoData } from '../data/seedData';
import ScenarioCard from '../components/ScenarioCard';

const steps = [
  {
    num: '1',
    title: 'Choose a scenario',
    desc: 'Select from real-world hospitality leadership situations across front office, F&B, and general management.',
  },
  {
    num: '2',
    title: 'Make decisions',
    desc: 'Face real hospitality situations with no easy answers. Each choice shapes your outcome across multiple dimensions.',
  },
  {
    num: '3',
    title: 'Review your results',
    desc: 'See your scores, read the outcome of every decision, and study the instructor debrief to deepen your understanding.',
  },
];

export default function Home() {
  const [scenarios, setScenarios] = useState([]);

  useEffect(() => {
    seedDemoData();
    setScenarios(getAllScenarios());
    document.title = 'HospitalitySim';
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-6 py-12 sm:py-16">
      <header className="text-center mb-14 sm:mb-16">
        <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold mb-4 tracking-tight">
          HospitalitySim
        </h1>
        <p className="text-base sm:text-lg text-charcoal/60 max-w-2xl mx-auto leading-relaxed">
          Scenario-based leadership training for hospitality professionals
        </p>
      </header>

      <section className="mb-14 sm:mb-16">
        <div className="max-w-2xl mx-auto text-center">
          <p className="text-charcoal/60 leading-relaxed">
            Each scenario places you in a real hospitality leadership situation. Make decisions,
            see consequences, and learn from the debrief.
          </p>
        </div>
      </section>

      <section className="grid sm:grid-cols-2 md:grid-cols-3 gap-5 sm:gap-6 mb-16 sm:mb-20">
        {scenarios.map((scenario) => (
          <ScenarioCard key={scenario.id} scenario={scenario} />
        ))}
      </section>

      {/* How it works */}
      <section className="mb-16 sm:mb-20">
        <h2 className="font-heading text-2xl font-semibold text-center mb-10">How it works</h2>
        <div className="grid sm:grid-cols-3 gap-8">
          {steps.map((step) => (
            <div key={step.num} className="text-center">
              <div className="w-10 h-10 rounded-full bg-amber/10 text-amber font-heading font-bold text-lg flex items-center justify-center mx-auto mb-3">
                {step.num}
              </div>
              <h3 className="font-semibold mb-1.5">{step.title}</h3>
              <p className="text-sm text-charcoal/60 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="text-center border-t border-charcoal/8 pt-8 space-y-2">
        <p className="text-sm text-charcoal/40">
          A professional development platform for hospitality education
        </p>
        <Link
          to="/instructor"
          className="inline-block text-xs text-charcoal/30 hover:text-amber transition-colors"
        >
          Instructor view
        </Link>
      </footer>
    </div>
  );
}
