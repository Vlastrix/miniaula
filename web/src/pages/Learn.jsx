import { Link, useParams } from 'react-router';
import RemoteState from '../components/ui/RemoteState';
import EmptyState from '../components/ui/EmptyState';
import LearningSidebar from '../components/learning/LearningSidebar';
import LessonContent from '../components/learning/LessonContent';
import LockedLesson from '../components/learning/LockedLesson';
import { useLearning } from '../hooks/useLearning';

export default function Learn() {
  const { courseId, lessonId } = useParams();
  const learning = useLearning(courseId, lessonId);
  return (
    <main id="contenido" className="page-wrap">
      <Link className="mb-7 inline-block text-indigo-600 font-semibold" to="/mis-cursos">
        ← Mis cursos
      </Link>
      <RemoteState resource={learning.resource}>
        {({ snapshot, lesson, blocked }) => (
          <div className="learning-layout">
            <LearningSidebar snapshot={snapshot} selected={lesson?.id || blocked?.id} />
            {blocked ? (
              <LockedLesson lesson={blocked} />
            ) : lesson ? (
              <LessonContent
                snapshot={snapshot}
                lesson={lesson}
                busy={learning.busy}
                error={learning.error}
                onComplete={learning.complete}
                onAttempt={learning.attempt}
                quizResult={learning.quizResult}
              />
            ) : (
              <EmptyState title="Todavía no hay lecciones">
                El instructor está preparando el contenido de este curso.
              </EmptyState>
            )}
          </div>
        )}
      </RemoteState>
    </main>
  );
}
