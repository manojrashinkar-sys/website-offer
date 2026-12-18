import { useState } from 'react';
import { tr } from '../../i18n/core';
import { questions, questionTopics } from '../../content/planContent';

/** Every common question, filtered by topic or by a word. */
export default function Questions() {
  const [topic, setTopic] = useState(questionTopics[0]);
  const [word, setWord] = useState('');
  const find = word.trim().toLowerCase();
  const list = questions.filter((item) => (find ? `${item.q} ${item.a} ${tr(item.q)} ${tr(item.a)}`.toLowerCase().includes(find) : item.topic === topic));

  return (
    <section className="n-sec n-faq" id="questions">
      <div className="n-w n-faqgrid">
        <div>
          <h2>Questions, answered</h2>
          <input type="search" aria-label="Search the questions" placeholder="Search, for example “domain”" value={word} onChange={(e) => setWord(e.target.value)} />
          <div className="n-opts" role="group" aria-label="Topic">
            {questionTopics.map((item) => (
              <button key={item} type="button" aria-pressed={!find && item === topic} onClick={() => { setTopic(item); setWord(''); }}>{item}</button>
            ))}
          </div>
        </div>
        <div>
          <p className="n-sr" role="status">{list.length} questions shown</p>
          {list.map((item) => <details key={item.q}><summary>{item.q}</summary><p>{item.a}</p></details>)}
          {list.length === 0 && <p>No match for that word. Try another, or ask us directly on WhatsApp.</p>}
        </div>
      </div>
    </section>
  );
}
