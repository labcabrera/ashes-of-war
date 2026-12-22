/**
 * CampaignPage — placeholder for the future campaign mode.
 */
import { useTranslation } from 'react-i18next';
import PageHeading from '../components/common/PageHeading';

export default function CampaignPage() {
  const { t } = useTranslation();
  return (
    <PageHeading title={t('campaign.title')} intro={t('campaign.comingSoon')} />
  );
}
