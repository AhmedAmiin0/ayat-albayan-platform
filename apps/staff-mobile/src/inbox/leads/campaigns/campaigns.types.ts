/** May the viewer open «الحملات» here: the section on, an admin base role, broadcast.send. */
export interface CampaignsAccess {
  read: boolean;
  /** Names need inbox.read; without it the report shows counts only. */
  names: boolean;
}
