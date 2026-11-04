import { useAuth } from '../hooks/useAuth';
import { PageHeading } from '../components/UI';
import ProfileSummary from '../components/profile/ProfileSummary';
import ProfileForm from '../components/profile/ProfileForm';

export default function Profile() {
  const { user } = useAuth();
  return (
    <main id="contenido" className="page-wrap">
      <PageHeading eyebrow="ESTE ES TU ESPACIO" title="Un poco sobre ti">
        Mantén tus datos al día y sigue tu camino.
      </PageHeading>
      <div className="profile-layout">
        <ProfileSummary user={user} />
        <ProfileForm />
      </div>
    </main>
  );
}
