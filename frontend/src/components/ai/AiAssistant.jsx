import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import AiChatButton from './AiChatButton';
import AiChatPanel from './AiChatPanel';

const AiAssistant = () => {
  const { user } = useAuth();
  const [isOpen, setOpen] = useState(false);

  if (!user) return null;

  return (
    <>
      <AiChatButton onClick={() => setOpen(true)} />
      <AiChatPanel isOpen={isOpen} onClose={() => setOpen(false)} />
    </>
  );
};

export default AiAssistant;
