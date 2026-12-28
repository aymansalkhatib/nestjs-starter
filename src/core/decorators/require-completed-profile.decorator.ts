import { UseGuards } from '@nestjs/common';

import { ProfileCompletionGuard } from 'core/guards/profile-completion.guard';

/** Closes a route to accounts that have not completed their profile yet. */
export const RequireCompletedProfile = () => UseGuards(ProfileCompletionGuard);
