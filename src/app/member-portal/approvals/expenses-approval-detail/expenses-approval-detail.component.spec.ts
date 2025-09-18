import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExpensesApprovalDetailComponent } from './expenses-approval-detail.component';

describe('ExpensesApprovalDetailComponent', () => {
  let component: ExpensesApprovalDetailComponent;
  let fixture: ComponentFixture<ExpensesApprovalDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ExpensesApprovalDetailComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ExpensesApprovalDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
