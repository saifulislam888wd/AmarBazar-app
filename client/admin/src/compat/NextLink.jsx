import { forwardRef } from 'react';

const NextLink = forwardRef(function NextLink({ href, ...props }, ref) {
  return <a ref={ref} href={href} {...props} />;
});

export default NextLink;
