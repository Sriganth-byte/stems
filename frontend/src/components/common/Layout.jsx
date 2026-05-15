import Sidebar from './Sidebar';
import Navbar from './Navbar';
import AiAssistant from '../ai/AiAssistant';

const Layout = ({ children }) => {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <Navbar />
      <main className="ml-72 p-6 lg:p-8">
        {children}
      </main>
      <AiAssistant />
    </div>
  );
};

export default Layout;
