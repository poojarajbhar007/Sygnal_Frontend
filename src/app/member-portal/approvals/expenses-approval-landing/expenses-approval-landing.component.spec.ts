import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExpensesApprovalLandingComponent } from './expenses-approval-landing.component';

describe('ExpensesApprovalLandingComponent', () => {
  let component: ExpensesApprovalLandingComponent;
  let fixture: ComponentFixture<ExpensesApprovalLandingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ExpensesApprovalLandingComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ExpensesApprovalLandingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
