import { Callout, IconButton } from '@radix-ui/themes';
import { Cross2Icon, CheckCircledIcon, CrossCircledIcon, InfoCircledIcon } from '@radix-ui/react-icons';
import { useToast } from '../hooks/useToast';
import { motion, AnimatePresence } from 'framer-motion';
import './ToastContainer.css';

function ToastContainer() {
  const { toasts, removeToast } = useToast();

  const getToastColor = (type) => {
    switch (type) {
      case 'success': return 'green';
      case 'error': return 'red';
      case 'info': return 'blue';
      default: return 'gray';
    }
  };

  const getToastIcon = (type) => {
    switch (type) {
      case 'success': return <CheckCircledIcon />;
      case 'error': return <CrossCircledIcon />;
      case 'info': return <InfoCircledIcon />;
      default: return <InfoCircledIcon />;
    }
  };

  return (
    <div className="toast-container">
      <AnimatePresence>
        {toasts.map(toast => (
          <motion.div
            key={toast.id}
            initial={{ x: 400, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 400, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="toast-item"
          >
            <Callout.Root color={getToastColor(toast.type)} className="toast-callout">
              <Callout.Icon>
                {getToastIcon(toast.type)}
              </Callout.Icon>
              <Callout.Text>
                {toast.message}
              </Callout.Text>
              <IconButton
                size="1"
                variant="ghost"
                color={getToastColor(toast.type)}
                onClick={() => removeToast(toast.id)}
                className="toast-close"
              >
                <Cross2Icon />
              </IconButton>
            </Callout.Root>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export default ToastContainer;