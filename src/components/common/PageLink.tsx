/**
 * PageLink - link to another page of the application, whose change is animated. Use it instead of the
 * link of the router.
 */
import { forwardRef } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

const PageLink = forwardRef<HTMLAnchorElement, LinkProps>(function PageLink(props, ref) {
  return <Link ref={ref} viewTransition {...props} />;
});

export default PageLink;
