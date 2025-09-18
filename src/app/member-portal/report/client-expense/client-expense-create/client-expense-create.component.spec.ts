import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientExpenseCreateComponent } from './client-expense-create.component';

describe('ClientExpenseCreateComponent', () => {
  let component: ClientExpenseCreateComponent;
  let fixture: ComponentFixture<ClientExpenseCreateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ClientExpenseCreateComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ClientExpenseCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
