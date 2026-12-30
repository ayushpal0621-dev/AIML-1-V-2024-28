#include <stdio.h>
#include<stdlib.h>
struct link_list
{
    int data;
    struct link_list *next;

};

typedef struct link_list node;
node *start;
int num;

void create (node *);
void add_element(int pos, int data);
void display(node *);


void create(node *ptr){
  int ch;
  num=0;
  do{
    printf("\nInput the values of the node : %d:",(num+1));
    scanf("%d",&ptr->data);
    printf("\nfor continue press 1 ->:");
    scanf("%d",&ch);
    if(ch==1){
      ptr->next=(node *)malloc(sizeof(node));
      ptr=ptr->next;
    }
    num++;
  }
  while (ch==1);
  ptr->next=NULL;
  printf("\nTotal Nodes = %d", num);
}


void add_element(int pos,int data){
  node *newnode ,*temp;
  newnode=(node *)malloc(sizeof(node));


  newnode->data=data;
  newnode->next=NULL;

  temp =start;
  for(int i=1;i<pos-1 && temp!=NULL;i++){
    temp=temp->next;

  }

  newnode->next=temp->next;
  temp->next=newnode;
  printf("\nNode inserted successfully!");
}

void display(node *ptr){
  while(ptr!=NULL){
     printf("%d\t",ptr->data);
     ptr=ptr->next;
}
}



int main()
{
  int ch,pos,data;
  start = (node *)malloc(sizeof(node));
    do{
        printf("\nPress 1 for create: ");
        printf("\nPress 2 for display: ");
        printf("\nPress 3 for InsertAtPosition: ");
        printf("\nEnter your choice : ");
        scanf("%d",&ch);
      switch(ch)
      {
        case 1:create(start);
              break;
        case 2:
            printf("\ncreated list is as follow : \n");
          display(start);
            break;
        case 3:
            printf("\nEnter the position: ");
            scanf("%d", &pos);

            printf("Enter the data: ");
            scanf("%d", &data);

            add_element(pos, data);

    }while(ch!=0);
    return 0;
}
