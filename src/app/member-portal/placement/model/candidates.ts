import { Item } from "./item";

export class Candidate {
    employeeId: number;
    employeeName: string;
    itemList: Item[];
    itemStatus: string;
    success: boolean = false;
    isAccepted: boolean;
    placementCandidateId: number;
    isSelectedCandidate: boolean;
}