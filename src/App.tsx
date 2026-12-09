import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MainLayout } from './layouts/MainLayout';
import { Grammar } from './pages/Grammar';
import { GrammarDetail } from './pages/GrammarDetail';
import { Home } from './pages/Home';
import { IrregularVerbs } from './pages/IrregularVerbs';
import { LessonDetail } from './pages/LessonDetail';
import { Lessons } from './pages/Lessons';
import { NotFound } from './pages/NotFound';
import { PlacementTest } from './pages/PlacementTest';
import { PracticeGenerator } from './pages/PracticeGenerator';
import { Progress } from './pages/Progress';
import { QuizDetail } from './pages/QuizDetail';
import { Quizzes } from './pages/Quizzes';
import { Reading } from './pages/Reading';
import { ReadingDetail } from './pages/ReadingDetail';
import { Review } from './pages/Review';
import { Roadmap } from './pages/Roadmap';
import { Vocabulary } from './pages/Vocabulary';
import { Writing } from './pages/Writing';
import { WritingDetail } from './pages/WritingDetail';

/**
 * Định tuyến chính gồm đầy đủ 16 route của ứng dụng English Zero to Hero.
 */
export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/placement-test" element={<PlacementTest />} />
          <Route path="/roadmap" element={<Roadmap />} />
          <Route path="/lessons" element={<Lessons />} />
          <Route path="/lesson/:slug" element={<LessonDetail />} />
          <Route path="/vocabulary" element={<Vocabulary />} />
          <Route path="/grammar" element={<Grammar />} />
          <Route path="/grammar/:slug" element={<GrammarDetail />} />
          <Route path="/irregular-verbs" element={<IrregularVerbs />} />
          <Route path="/reading" element={<Reading />} />
          <Route path="/reading/:slug" element={<ReadingDetail />} />
          <Route path="/writing" element={<Writing />} />
          <Route path="/writing/:slug" element={<WritingDetail />} />
          <Route path="/practice" element={<PracticeGenerator />} />
          <Route path="/quizzes" element={<Quizzes />} />
          <Route path="/quiz/:id" element={<QuizDetail />} />
          <Route path="/review" element={<Review />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
